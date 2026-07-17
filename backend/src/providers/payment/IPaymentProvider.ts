import { CreateIntentParams, PaymentIntent, WebhookEvent } from '../../types/payment.types';

export interface IPaymentProvider {
  readonly name: string;
  createPaymentIntent(params: CreateIntentParams): Promise<PaymentIntent>;
  verifyWebhook(payload: unknown, signature: string, timestamp?: string): Promise<WebhookEvent>;
  refund(paymentId: string, amount: number): Promise<void>;
  /**
   * Re-fetch the live order status from the gateway's API. Used by
   * session-based checkout flows (e.g. Cashfree) whose browser return_url
   * redirect cannot be trusted and must be verified server-side instead.
   */
  verifyOrderStatus?(orderId: string): Promise<WebhookEvent | null>;
}
