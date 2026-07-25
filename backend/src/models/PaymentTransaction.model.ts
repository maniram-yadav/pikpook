import mongoose, { Schema, Document, Model } from 'mongoose';
import { randomUUID } from 'crypto';

export interface IPaymentTransaction {
  idempotencyKey: string;
  userId: string;
  type: 'recharge' | 'deduction' | 'refund' | 'credit' | 'adjustment';
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'refunded';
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

export interface IPaymentTransactionDocument extends IPaymentTransaction, Document<string> {}

const PaymentTransactionSchema = new Schema<IPaymentTransactionDocument>(
  {
    _id: {
      type: String,
      default: () => randomUUID(),
    },
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    userId: {
      type: String,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['recharge', 'deduction', 'refund', 'credit', 'adjustment'],
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded'],
      default: 'pending',
      index: true,
    },
    amountUsd: { type: Number, default: null },
    tokens: { type: Number, default: null },
    paymentProvider: { type: String, default: null },
    paymentId: { type: String, default: null, index: true },
    paymentIntentId: { type: String, default: null, index: true },
    packageId: { type: String, default: null },
    description: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
    webhookReceivedAt: { type: Date, default: null },
    webhookPayload: { type: Schema.Types.Mixed, default: null },
    errorMessage: { type: String, default: null },
    ipAddress: { type: String, default: null },
  },
  {
    timestamps: true,
    collection: 'payment_transactions',
  },
);

const PaymentTransaction: Model<IPaymentTransactionDocument> = mongoose.model<IPaymentTransactionDocument>(
  'PaymentTransaction',
  PaymentTransactionSchema,
);

export default PaymentTransaction;
