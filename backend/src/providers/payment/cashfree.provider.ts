import crypto from 'crypto';
import { IPaymentProvider } from './IPaymentProvider';
import { CreateIntentParams, PaymentIntent, WebhookEvent } from '../../types/payment.types';
import { config } from '../../config';
import { createLogger } from '../../config/logger';

const logger = createLogger('cashfree-provider');

const CASHFREE_API_VERSION = '2025-01-01';

interface CashfreeOrderResponse {
  cf_order_id: string;
  order_id: string;
  payment_session_id: string;
  order_status: string;
  order_amount: number;
  order_currency: string;
}

interface CashfreeWebhookBody {
  type: string;
  data: {
    order: { order_id: string; order_status: string };
    payment?: { cf_payment_id: string; payment_message?: string };
  };
}

export class CashfreeProvider implements IPaymentProvider {
  public readonly name = 'cashfree';
  private readonly baseUrl: string;

  constructor(
    private readonly appId: string,
    private readonly secretKey: string,
    private readonly webhookSecret: string | undefined,
    sandboxMode: boolean,
  ) {
    this.baseUrl = sandboxMode ? 'https://sandbox.cashfree.com/pg' : 'https://api.cashfree.com/pg';
  }

  private headers(): Record<string, string> {
    return {
      'x-client-id': this.appId,
      'x-client-secret': this.secretKey,
      'x-api-version': CASHFREE_API_VERSION,
      'Content-Type': 'application/json',
    };
  }

  async createPaymentIntent(params: CreateIntentParams): Promise<PaymentIntent> {
    logger.info("Cretaint payment intent for cashfree");
    try {
      const orderId = params.metadata.transactionId;
      if (!orderId) {
        throw new Error('Cashfree order creation requires metadata.transactionId');
      }

      logger.info('Creating Cashfree order', {
        userId: params.userId,
        amountUsd: params.amountUsd,
        orderId,
      });

      const cashfreeUrl = `${this.baseUrl}/orders`;
      logger.info(cashfreeUrl);
      logger.info(JSON.stringify(this.headers()));

      const response = await fetch(cashfreeUrl, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify({
          order_id: orderId,
          order_amount: params.amountUsd,
          order_currency: 'INR',
          customer_details: {
            customer_id: params.userId,
            customer_email: params.metadata.userEmail || undefined,
            // Cashfree requires a phone number on every order; the app doesn't
            // collect one at recharge time, so the Drop-in checkout page
            // prompts the customer for it directly.
            customer_phone: '9999999999',
          },
          // Both URLs point at the frontend, which proxies through to the
          // backend's /api/transactions/callback|webhook/cashfree endpoints —
          // the frontend is the only public origin in some deployments, and
          // it also owns the final browser redirect after the callback.
          order_meta: {
            return_url: `${config.frontendUrl}/api/payment/cashfree/callback?transactionId=${orderId}&order_id={order_id}`,
            notify_url: `${config.frontendUrl}/api/payment/cashfree/webhook`,
          },
        }),
      });
      const data = (await response.json()) as CashfreeOrderResponse & { message?: string };
      if (!response.ok) {
        logger.error("cashfree ordre creation failed")
        throw new Error(data.message || `Cashfree order creation failed with status ${response.status}`);
      }

      logger.info('Cashfree order created', { orderId: data.order_id });

      return {
        id: data.order_id,
        orderId: data.order_id,
        sessionId: data.payment_session_id,
        amount: params.amountUsd,
        currency: 'USD',
        provider: 'cashfree',
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Failed to create Cashfree order', { error: message });
      throw new Error(`Cashfree order creation failed: ${message}`);
    }
  }

  async verifyWebhook(payload: unknown, signature: string, timestamp?: string): Promise<WebhookEvent> {
    try {
      logger.info('Verifying Cashfree webhook');

      if (!this.webhookSecret) {
        throw new Error('Cashfree webhook secret is not configured');
      }
      if (!timestamp) {
        throw new Error('Missing Cashfree webhook timestamp');
      }

      const rawBody = typeof payload === 'string' ? payload : JSON.stringify(payload);
      const signedData = `${timestamp}.${rawBody}`;
      const expectedSignature = crypto
        .createHmac('sha256', this.webhookSecret)
        .update(signedData)
        .digest('base64');

      const valid =
        expectedSignature.length === signature.length &&
        crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(signature));
      if (!valid) {
        throw new Error('Invalid Cashfree webhook signature');
      }

      const parsed = typeof payload === 'string' ? (JSON.parse(payload) as CashfreeWebhookBody) : (payload as CashfreeWebhookBody);

      const isSuccess = parsed.type === 'PAYMENT_SUCCESS_WEBHOOK' && parsed.data.order.order_status === 'PAID';

      logger.info('Cashfree webhook verified', {
        webhookType: parsed.type,
        orderId: parsed.data.order.order_id,
      });

      return {
        type: isSuccess ? 'payment.success' : 'payment.failed',
        paymentId: parsed.data.payment?.cf_payment_id ?? parsed.data.order.order_id,
        userId: '',
        amountUsd: 0,
        metadata: { orderId: parsed.data.order.order_id },
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Cashfree webhook verification failed', { error: message });
      throw new Error(`Cashfree webhook verification failed: ${message}`);
    }
  }

  async verifyOrderStatus(orderId: string): Promise<WebhookEvent | null> {
    try {
      logger.info('Fetching live Cashfree order status', { orderId });

      const response = await fetch(`${this.baseUrl}/orders/${orderId}`, {
        method: 'GET',
        headers: this.headers(),
      });

      const data = (await response.json()) as CashfreeOrderResponse & { message?: string };
      logger.info("Order Id status : ",response);

      if (!response.ok) {
        logger.error(data.message || `Cashfree order lookup failed with status ${response.status}`);
        throw new Error(data.message || `Cashfree order lookup failed with status ${response.status}`);
      }

      return {
        type: data.order_status === 'PAID' ? 'payment.success' : 'payment.failed',
        paymentId: data.cf_order_id ?? data.order_id,
        userId: '',
        amountUsd: 0,
        metadata: { orderId: data.order_id, orderStatus: data.order_status },
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Cashfree order status lookup failed', { error: message, orderId });
      return null;
    }
  }

  async refund(paymentId: string, amount: number): Promise<void> {
    try {
      logger.info('Creating Cashfree refund', { orderId: paymentId, amount });

      const response = await fetch(`${this.baseUrl}/orders/${paymentId}/refunds`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify({
          refund_id: `refund_${paymentId}_${Date.now()}`,
          refund_amount: amount,
          refund_note: 'Refund issued via PikPook',
        }),
      });

      const data = (await response.json()) as { message?: string };
      if (!response.ok) {
        throw new Error(data.message || `Cashfree refund failed with status ${response.status}`);
      }

      logger.info('Cashfree refund created successfully', { orderId: paymentId });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Cashfree refund failed', { error: message, orderId: paymentId });
      throw new Error(`Cashfree refund failed: ${message}`);
    }
  }
}
