import { Types } from 'mongoose';
import { userRepository } from '../repositories/user.repository.factory';
import { transactionRepository } from '../repositories/transaction.repository';
import { createLogger } from '../config/logger';
import { AppError } from '../middleware/errorHandler';
import { PaginationOptions, PaginatedResult } from '../repositories/base.repository';
import { ITransactionDocument } from '../models/Transaction.model';

const logger = createLogger('token-service');

class TokenService {
  async getBalance(userId: string): Promise<number> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    return user.tokenBalance;
  }

  async validateSufficientBalance(
    userId: string,
    required: number,
  ): Promise<void> {
    const balance = await this.getBalance(userId);
    if (balance < required) {
      throw new AppError(
        `Insufficient token balance. Required: ${required}, available: ${balance}`,
        402,
        'INSUFFICIENT_BALANCE',
        { required, available: balance },
      );
    }
  }

  async deduct(
    userId: string,
    amount: number,
    jobId: string,
  ): Promise<void> {
    const updatedUser = await userRepository.updateTokenBalance(userId, -amount);
    if (!updatedUser) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    await transactionRepository.create({
      userId: updatedUser.id as any,
      type: 'deduction',
      tokens: amount,
      amountUsd: null,
      paymentProvider: null,
      paymentId: null,
      imageJobId: Types.ObjectId.isValid(jobId) ? (jobId as any) : null,
      balanceAfter: updatedUser.tokenBalance,
      description: `Token deduction for job ${jobId}`,
    } as Partial<ITransactionDocument>);

    logger.info('Tokens deducted', {
      userId,
      amount,
      jobId,
      balanceAfter: updatedUser.tokenBalance,
    });
  }

  async confirmDeduction(userId: string, amount: number): Promise<void> {
    // No-op: deduction is already committed atomically in deduct()
    logger.debug('Deduction confirmed (no-op)', { userId, amount });
  }

  async refund(userId: string, amount: number): Promise<void> {
    const updatedUser = await userRepository.updateTokenBalance(userId, amount);
    if (!updatedUser) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    await transactionRepository.create({
      userId: updatedUser.id as any,
      type: 'refund',
      tokens: amount,
      amountUsd: null,
      paymentProvider: null,
      paymentId: null,
      imageJobId: null,
      balanceAfter: updatedUser.tokenBalance,
      description: `Token refund of ${amount} tokens`,
    } as Partial<ITransactionDocument>);

    logger.info('Tokens refunded', {
      userId,
      amount,
      balanceAfter: updatedUser.tokenBalance,
    });
  }

  async credit(
    userId: string,
    amount: number,
    transactionId: string,
  ): Promise<void> {
    const updatedUser = await userRepository.updateTokenBalance(userId, amount);
    if (!updatedUser) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    await transactionRepository.create({
      userId: updatedUser.id as any,
      type: 'credit',
      tokens: amount,
      amountUsd: null,
      paymentProvider: null,
      paymentId: transactionId,
      imageJobId: null,
      balanceAfter: updatedUser.tokenBalance,
      description: `Token credit of ${amount} tokens`,
    } as Partial<ITransactionDocument>);

    logger.info('Tokens credited', {
      userId,
      amount,
      transactionId,
      balanceAfter: updatedUser.tokenBalance,
    });
  }

  async getTransactionHistory(
    userId: string,
    options?: PaginationOptions & { type?: string },
  ): Promise<PaginatedResult<ITransactionDocument>> {
    return transactionRepository.findByUserId(userId, options);
  }
}

export const tokenService = new TokenService();
