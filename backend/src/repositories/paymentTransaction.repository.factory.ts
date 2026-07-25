import { config } from '../config';
import { IPaymentTransactionRepository } from './paymentTransaction.repository.interface';
import { mongoPaymentTransactionRepository } from './paymentTransaction.mongo.repository';
import { postgresPaymentTransactionRepository } from './paymentTransaction.postgres.repository';

// Selected once at startup based on DB_PROVIDER (mongo | postgres).
export const paymentTransactionRepository: IPaymentTransactionRepository =
  config.dbProvider === 'postgres'
    ? postgresPaymentTransactionRepository
    : mongoPaymentTransactionRepository;
