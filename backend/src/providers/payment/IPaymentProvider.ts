import { CreateIntentParams, PaymentIntent, WebhookEvent } from '../../types/payment.types';

export interface IPaymentProvider {
  readonly name: string;
  createPaymentIntent(params: CreateIntentParams): Promise<PaymentIntent>;
  verifyWebhook(payload: unknown, signature: string): Promise<WebhookEvent>;
  refund(paymentId: string, amount: number): Promise<void>;
}
