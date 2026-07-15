import { config } from '../config';
import { IUserDocument } from '../models/User.model';
import { IUserRecord } from '../types/user.types';
import { IUserRepository } from './user.repository.interface';
import { userRepository as mongoUserRepository } from './user.repository';
import { postgresUserRepository } from './user.postgres.repository';

function toRecord(doc: IUserDocument): IUserRecord {
  return {
    id: doc.id,
    email: doc.email,
    passwordHash: doc.passwordHash,
    name: doc.name,
    role: doc.role,
    tokenBalance: doc.tokenBalance,
    oauthProviders: doc.oauthProviders,
    refreshToken: doc.refreshToken,
    resetPasswordToken: doc.resetPasswordToken,
    resetPasswordExpires: doc.resetPasswordExpires,
    isActive: doc.isActive,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

// Adapts the Mongoose-backed repository to the storage-agnostic IUserRepository
// interface so callers don't depend on IUserDocument/Mongoose types.
class MongoUserRepositoryAdapter implements IUserRepository {
  async findById(id: string): Promise<IUserRecord | null> {
    const doc = await mongoUserRepository.findById(id);
    return doc ? toRecord(doc) : null;
  }

  async findByEmail(email: string): Promise<IUserRecord | null> {
    const doc = await mongoUserRepository.findByEmail(email);
    return doc ? toRecord(doc) : null;
  }

  async create(data: Partial<IUserRecord>): Promise<IUserRecord> {
    const doc = await mongoUserRepository.create(data as Partial<IUserDocument>);
    return toRecord(doc);
  }

  async updateById(id: string, update: Partial<IUserRecord>): Promise<IUserRecord | null> {
    const doc = await mongoUserRepository.updateById(id, update);
    return doc ? toRecord(doc) : null;
  }

  async updateTokenBalance(userId: string, amount: number): Promise<IUserRecord | null> {
    const doc = await mongoUserRepository.updateTokenBalance(userId, amount);
    return doc ? toRecord(doc) : null;
  }

  async setRefreshToken(userId: string, token: string | null): Promise<void> {
    await mongoUserRepository.setRefreshToken(userId, token);
  }

  async findByResetToken(token: string): Promise<IUserRecord | null> {
    const doc = await mongoUserRepository.findByResetToken(token);
    return doc ? toRecord(doc) : null;
  }
}

// Selected once at startup based on DB_PROVIDER (mongo | postgres).
export const userRepository: IUserRepository =
  config.dbProvider === 'postgres' ? postgresUserRepository : new MongoUserRepositoryAdapter();
