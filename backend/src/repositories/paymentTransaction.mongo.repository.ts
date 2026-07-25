import PaymentTransactionModel, {
  IPaymentTransactionDocument,
} from '../models/PaymentTransaction.model';
import { IPaymentTransactionRepository } from './paymentTransaction.repository.interface';
import {
  PaymentTransaction,
  CreateTransactionParams,
  UpdateTransactionStatusParams,
  ListTransactionsOptions,
  TransactionListResult,
} from '../types/paymentTransaction.types';

// ─── Document mapper ───────────────────────────────────────────────────────────

function toTransaction(doc: IPaymentTransactionDocument): PaymentTransaction {
  return {
    id: doc.id,
    idempotencyKey: doc.idempotencyKey,
    userId: doc.userId,
    type: doc.type,
    status: doc.status,
    amountUsd: doc.amountUsd,
    tokens: doc.tokens,
    paymentProvider: doc.paymentProvider,
    paymentId: doc.paymentId,
    paymentIntentId: doc.paymentIntentId,
    packageId: doc.packageId,
    description: doc.description,
    metadata: doc.metadata,
    webhookReceivedAt: doc.webhookReceivedAt,
    webhookPayload: doc.webhookPayload,
    errorMessage: doc.errorMessage,
    ipAddress: doc.ipAddress,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

// ─── Repository ───────────────────────────────────────────────────────────────

export class MongoPaymentTransactionRepository implements IPaymentTransactionRepository {
  async create(params: CreateTransactionParams): Promise<PaymentTransaction> {
    const doc = await PaymentTransactionModel.create({
      idempotencyKey: params.idempotencyKey,
      userId: params.userId,
      type: params.type,
      status: 'pending',
      amountUsd: params.amountUsd ?? null,
      tokens: params.tokens ?? null,
      paymentProvider: params.paymentProvider ?? null,
      paymentId: params.paymentId ?? null,
      paymentIntentId: params.paymentIntentId ?? null,
      packageId: params.packageId ?? null,
      description: params.description,
      metadata: params.metadata ?? {},
      ipAddress: params.ipAddress ?? null,
    });
    return toTransaction(doc);
  }

  async findByIdempotencyKey(key: string): Promise<PaymentTransaction | null> {
    const doc = await PaymentTransactionModel.findOne({ idempotencyKey: key }).exec();
    return doc ? toTransaction(doc) : null;
  }

  async findByPaymentId(paymentId: string): Promise<PaymentTransaction | null> {
    const doc = await PaymentTransactionModel.findOne({
      $or: [{ paymentId }, { paymentIntentId: paymentId }],
    })
      .sort({ createdAt: -1 })
      .exec();
    return doc ? toTransaction(doc) : null;
  }

  async findById(id: string): Promise<PaymentTransaction | null> {
    const doc = await PaymentTransactionModel.findById(id).exec();
    return doc ? toTransaction(doc) : null;
  }

  async list(options: ListTransactionsOptions): Promise<TransactionListResult> {
    const filter: Record<string, unknown> = {};
    if (options.userId) filter.userId = options.userId;
    if (options.status) filter.status = options.status;
    if (options.type) filter.type = options.type;

    const limit = Math.min(options.limit ?? 20, 100);
    const offset = options.offset ?? 0;

    const [docs, total] = await Promise.all([
      PaymentTransactionModel.find(filter)
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit)
        .exec(),
      PaymentTransactionModel.countDocuments(filter).exec(),
    ]);

    return {
      transactions: docs.map(toTransaction),
      total,
      limit,
      offset,
    };
  }

  async updateStatus(
    id: string,
    params: UpdateTransactionStatusParams,
  ): Promise<PaymentTransaction> {
    const update: Record<string, unknown> = { status: params.status };
    if (params.paymentId !== undefined) update.paymentId = params.paymentId;
    if (params.paymentIntentId !== undefined) update.paymentIntentId = params.paymentIntentId;
    if (params.paymentProvider !== undefined) update.paymentProvider = params.paymentProvider;
    if (params.errorMessage !== undefined) update.errorMessage = params.errorMessage;
    if (params.webhookPayload !== undefined) {
      update.webhookPayload = params.webhookPayload;
      update.webhookReceivedAt = new Date();
    }

    const doc = await PaymentTransactionModel.findByIdAndUpdate(id, update, { new: true }).exec();
    if (!doc) {
      throw new Error(`Payment transaction not found: ${id}`);
    }
    return toTransaction(doc);
  }

  async attachPaymentIntent(
    id: string,
    paymentIntentId: string,
    paymentProvider: string,
    paymentId?: string,
  ): Promise<PaymentTransaction> {
    const doc = await PaymentTransactionModel.findById(id).exec();
    if (!doc) {
      throw new Error(`Payment transaction not found: ${id}`);
    }

    const updated = await PaymentTransactionModel.findByIdAndUpdate(
      id,
      {
        paymentIntentId,
        paymentProvider,
        paymentId: paymentId ?? doc.paymentId,
        status: 'processing',
      },
      { new: true },
    ).exec();

    return toTransaction(updated!);
  }
}

export const mongoPaymentTransactionRepository = new MongoPaymentTransactionRepository();
