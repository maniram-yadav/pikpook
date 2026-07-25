import {
  PaymentTransaction,
  CreateTransactionParams,
  UpdateTransactionStatusParams,
  ListTransactionsOptions,
  TransactionListResult,
} from '../types/paymentTransaction.types';

export interface IPaymentTransactionRepository {
  create(params: CreateTransactionParams): Promise<PaymentTransaction>;
  findByIdempotencyKey(key: string): Promise<PaymentTransaction | null>;
  findByPaymentId(paymentId: string): Promise<PaymentTransaction | null>;
  findById(id: string): Promise<PaymentTransaction | null>;
  list(options: ListTransactionsOptions): Promise<TransactionListResult>;
  updateStatus(
    id: string,
    params: UpdateTransactionStatusParams,
  ): Promise<PaymentTransaction>;
  attachPaymentIntent(
    id: string,
    paymentIntentId: string,
    paymentProvider: string,
    paymentId?: string,
  ): Promise<PaymentTransaction>;
}
