import Razorpay from 'razorpay';
import crypto from 'crypto';
import { IPaymentProvider } from './IPaymentProvider';
import { CreateIntentParams, PaymentIntent, WebhookEvent } from '../../types/payment.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('razorpay-provider');

interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

interface RazorpayWebhookPayload {
  event: string;
  payload: {
    payment: {
      entity: {
        id: string;
        order_id: string;
        amount: number;
        currency: string;
        notes: Record<string, string>;
      };
    };
  };
}

export class RazorpayProvider implements IPaymentProvider {
  public readonly name = 'razorpay';
  private readonly client: InstanceType<typeof Razorpay>;
  private readonly keyId: string;
  private readonly webhookSecret: string;

  constructor(keyId: string, keySecret: string, webhookSecret: string) {
    this.keyId = keyId;
    this.webhookSecret = webhookSecret;
    this.client = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }

  async createPaymentIntent(params: CreateIntentParams): Promise<PaymentIntent> {
    try {
      logger.info('Creating Razorpay order', {
        userId: params.userId,
        amountUsd: params.amountUsd,
      });

      const amountPaise = Math.round(params.amountUsd * 100);

      const order = (await this.client.orders.create({
        amount: amountPaise,
        currency: 'USD',
        notes: {
          ...params.metadata,
          userId: params.userId,
        },
      })) as unknown as RazorpayOrder;

      logger.info('Razorpay order created', { orderId: order.id });

      return {
        id: order.id,
        orderId: order.id,
        keyId: this.keyId,
        amount: params.amountUsd,
        currency: 'USD',
        provider: 'razorpay',
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Failed to create Razorpay order', { error: message });
      throw new Error(`Razorpay order creation failed: ${message}`);
    }
  }

  async verifyWebhook(payload: unknown, signature: string): Promise<WebhookEvent> {
    try {
      logger.info('Verifying Razorpay webhook');

      const rawBody = typeof payload === 'string' ? payload : JSON.stringify(payload);

      const expectedSignature = crypto
        .createHmac('sha256', this.webhookSecret)
        .update(rawBody)
        .digest('hex');

      if (expectedSignature !== signature) {
        throw new Error('Invalid Razorpay webhook signature');
      }

      const parsed =
        typeof payload === 'string'
          ? (JSON.parse(payload) as RazorpayWebhookPayload)
          : (payload as RazorpayWebhookPayload);

      let type: WebhookEvent['type'];
      if (parsed.event === 'payment.captured') {
        type = 'payment.success';
      } else if (parsed.event === 'payment.failed') {
        type = 'payment.failed';
      } else {
        throw new Error(`Unhandled Razorpay event: ${parsed.event}`);
      }

      const payment = parsed.payload.payment.entity;

      logger.info('Razorpay webhook verified', {
        event: parsed.event,
        paymentId: payment.id,
      });

      return {
        type,
        paymentId: payment.id,
        userId: payment.notes?.userId ?? '',
        amountUsd: payment.amount / 100,
        metadata: payment.notes ?? {},
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Razorpay webhook verification failed', { error: message });
      throw new Error(`Razorpay webhook verification failed: ${message}`);
    }
  }

  async refund(paymentId: string, amount: number): Promise<void> {
    try {
      logger.info('Creating Razorpay refund', { paymentId, amount });

      const amountPaise = Math.round(amount * 100);

      await (this.client.payments as any).refund(paymentId, {
        amount: amountPaise,
      });

      logger.info('Razorpay refund created successfully', { paymentId });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Razorpay refund failed', { error: message, paymentId });
      throw new Error(`Razorpay refund failed: ${message}`);
    }
  }
}
