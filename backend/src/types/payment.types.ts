export interface CreateIntentParams {
  amountUsd: number;
  userId: string;
  metadata: Record<string, string>;
}

export interface PaymentIntent {
  id: string;
  clientSecret?: string;
  orderId?: string;
  keyId?: string;
  amount: number;
  currency: string;
  provider: string;
}

export interface WebhookEvent {
  type: 'payment.success' | 'payment.failed';
  paymentId: string;
  userId: string;
  amountUsd: number;
  metadata: Record<string, string>;
}

export interface RechargePackage {
  id: string;
  name: string;
  priceUsd: number;
  tokens: number;
  bonusPercent: number;
}
