export type TransactionType =
  | 'recharge'
  | 'deduction'
  | 'refund'
  | 'credit'
  | 'adjustment';

export type TransactionStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'refunded';

export interface PaymentTransaction {
  id: string;
  idempotencyKey: string;
  userId: string;
  type: TransactionType;
  status: TransactionStatus;
  amountUsd: number | null;
  tokens: number | null;
  paymentProvider: string | null;
  paymentId: string | null;
  paymentIntentId: string | null;
  packageId: string | null;
  description: string;
  metadata: Record<string, unknown>;
  webhookReceivedAt: Date | null;
  webhookPayload: Record<string, unknown> | null;
  errorMessage: string | null;
  ipAddress: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Repository input shapes ──────────────────────────────────────────────────

export interface CreateTransactionParams {
  idempotencyKey: string;
  userId: string;
  type: TransactionType;
  amountUsd?: number;
  tokens?: number;
  paymentProvider?: string;
  paymentId?: string;
  paymentIntentId?: string;
  packageId?: string;
  description: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

export interface UpdateTransactionStatusParams {
  status: TransactionStatus;
  paymentId?: string;
  paymentIntentId?: string;
  paymentProvider?: string;
  errorMessage?: string;
  webhookPayload?: Record<string, unknown>;
}

export interface ListTransactionsOptions {
  userId?: string;
  status?: TransactionStatus;
  type?: TransactionType;
  limit?: number;
  offset?: number;
}

// ─── Webhook body ─────────────────────────────────────────────────────────────

export interface WebhookPayload {
  /** Matches the idempotency_key created at initiation time */
  idempotencyKey?: string;
  /** Provider-side payment reference (e.g. Stripe PaymentIntent ID) */
  paymentId?: string;
  paymentIntentId?: string;
  /** New status to apply */
  status: 'completed' | 'failed' | 'cancelled' | 'refunded' | 'processing';
  provider?: string;
  errorMessage?: string;
  /** Any extra provider-specific data to store alongside the event */
  metadata?: Record<string, unknown>;
}

// ─── Service output ───────────────────────────────────────────────────────────

export interface InitiateTransactionResult {
  transactionId: string;
  idempotencyKey: string;
  status: TransactionStatus;
}

export interface TransactionListResult {
  transactions: PaymentTransaction[];
  total: number;
  limit: number;
  offset: number;
}
