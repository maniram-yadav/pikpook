import Transaction, { ITransactionDocument } from '../models/Transaction.model';
import { BaseRepository, PaginationOptions, PaginatedResult } from './base.repository';

export class TransactionRepository extends BaseRepository<ITransactionDocument> {
  constructor() {
    super(Transaction);
  }

  async findByUserId(
    userId: string,
    options?: PaginationOptions & { type?: string },
  ): Promise<PaginatedResult<ITransactionDocument>> {
    const filter: Record<string, unknown> = { userId };
    if (options?.type) {
      filter.type = options.type;
    }
    return this.findAll(filter as any, options);
  }
}

export const transactionRepository = new TransactionRepository();
