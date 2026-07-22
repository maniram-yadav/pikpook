import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { randomUUID } from 'crypto';

export interface ITransaction {
  userId: string;
  type: 'credit' | 'deduction' | 'refund';
  tokens: number;
  amountUsd: number | null;
  paymentProvider: string | null;
  paymentId: string | null;
  imageJobId: Types.ObjectId | null;
  balanceAfter: number;
  description: string;
  createdAt: Date;
}

export interface ITransactionDocument extends ITransaction, Document<string> {}

const TransactionSchema = new Schema<ITransactionDocument>(
  {
    
        _id: {
          type: String,
          default: () => randomUUID(),
          index: true,
          unique:true,
        },
    userId: {
      type: String,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['credit', 'deduction', 'refund'],
      required: true,
    },
    tokens: { type: Number, required: true },
    amountUsd: { type: Number, default: null },
    paymentProvider: { type: String, default: null },
    paymentId: { type: String, default: null },
    imageJobId: { type: Schema.Types.ObjectId, default: null },
    balanceAfter: { type: Number, required: true },
    description: { type: String, required: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'transactions',
  },
);

const Transaction: Model<ITransactionDocument> = mongoose.model<ITransactionDocument>(
  'Transaction',
  TransactionSchema,
);

export default Transaction;
