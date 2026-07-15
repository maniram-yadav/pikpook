import { IUserRecord } from '../types/user.types';

export interface IUserRepository {
  findById(id: string): Promise<IUserRecord | null>;
  findByEmail(email: string): Promise<IUserRecord | null>;
  create(data: Partial<IUserRecord>): Promise<IUserRecord>;
  updateById(id: string, update: Partial<IUserRecord>): Promise<IUserRecord | null>;
  updateTokenBalance(userId: string, amount: number): Promise<IUserRecord | null>;
  setRefreshToken(userId: string, token: string | null): Promise<void>;
  findByResetToken(token: string): Promise<IUserRecord | null>;
}
