import { pgPool } from '../config/postgres';
import { IUserRepository } from './user.repository.interface';
import { IUserRecord, IOAuthProvider } from '../types/user.types';

// ─── Row mapper ───────────────────────────────────────────────────────────────

function rowToUser(row: Record<string, unknown>): IUserRecord {
  return {
    id:                    row.id as string,
    email:                 row.email as string,
    passwordHash:          row.password_hash as string,
    name:                  row.name as string,
    role:                  row.role as IUserRecord['role'],
    tokenBalance:          Number(row.token_balance),
    oauthProviders:        (row.oauth_providers as IOAuthProvider[]) ?? [],
    refreshToken:          (row.refresh_token as string) ?? null,
    resetPasswordToken:    (row.reset_password_token as string) ?? null,
    resetPasswordExpires:  row.reset_password_expires
      ? new Date(row.reset_password_expires as string)
      : null,
    isActive:              row.is_active as boolean,
    createdAt:             new Date(row.created_at as string),
    updatedAt:             new Date(row.updated_at as string),
  };
}

// Maps IUserRecord field names to their `users` table column names.
const COLUMN_BY_FIELD: Record<string, string> = {
  email: 'email',
  passwordHash: 'password_hash',
  name: 'name',
  role: 'role',
  tokenBalance: 'token_balance',
  oauthProviders: 'oauth_providers',
  refreshToken: 'refresh_token',
  resetPasswordToken: 'reset_password_token',
  resetPasswordExpires: 'reset_password_expires',
  isActive: 'is_active',
};

// ─── Repository ───────────────────────────────────────────────────────────────

export class PostgresUserRepository implements IUserRepository {
  async findById(id: string): Promise<IUserRecord | null> {
    const { rows } = await pgPool.query('SELECT * FROM users WHERE id = $1', [id]);
    return rows.length ? rowToUser(rows[0]) : null;
  }

  async findByEmail(email: string): Promise<IUserRecord | null> {
    const { rows } = await pgPool.query('SELECT * FROM users WHERE email = $1', [email]);
    return rows.length ? rowToUser(rows[0]) : null;
  }

  async create(data: Partial<IUserRecord>): Promise<IUserRecord> {
    const { rows } = await pgPool.query(
      `INSERT INTO users (
         email, password_hash, name, role, token_balance,
         oauth_providers, refresh_token, reset_password_token,
         reset_password_expires, is_active
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [
        data.email,
        data.passwordHash,
        data.name,
        data.role ?? 'user',
        data.tokenBalance ?? 0,
        JSON.stringify(data.oauthProviders ?? []),
        data.refreshToken ?? null,
        data.resetPasswordToken ?? null,
        data.resetPasswordExpires ?? null,
        data.isActive ?? true,
      ],
    );
    return rowToUser(rows[0]);
  }

  async updateById(id: string, update: Partial<IUserRecord>): Promise<IUserRecord | null> {
    const sets: string[] = [];
    const values: unknown[] = [id];
    let idx = 2;

    for (const [field, column] of Object.entries(COLUMN_BY_FIELD)) {
      if (!(field in update)) continue;
      const value = (update as Record<string, unknown>)[field];
      sets.push(`${column} = $${idx++}`);
      values.push(field === 'oauthProviders' ? JSON.stringify(value) : value);
    }

    if (sets.length === 0) {
      return this.findById(id);
    }

    const { rows } = await pgPool.query(
      `UPDATE users SET ${sets.join(', ')} WHERE id = $1 RETURNING *`,
      values,
    );
    return rows.length ? rowToUser(rows[0]) : null;
  }

  async updateTokenBalance(userId: string, amount: number): Promise<IUserRecord | null> {
    const { rows } = await pgPool.query(
      `UPDATE users SET token_balance = token_balance + $2 WHERE id = $1 RETURNING *`,
      [userId, amount],
    );
    return rows.length ? rowToUser(rows[0]) : null;
  }

  async setRefreshToken(userId: string, token: string | null): Promise<void> {
    await pgPool.query('UPDATE users SET refresh_token = $2 WHERE id = $1', [userId, token]);
  }

  async findByResetToken(token: string): Promise<IUserRecord | null> {
    const { rows } = await pgPool.query(
      `SELECT * FROM users
       WHERE reset_password_token = $1 AND reset_password_expires > NOW()`,
      [token],
    );
    return rows.length ? rowToUser(rows[0]) : null;
  }
}

export const postgresUserRepository = new PostgresUserRepository();
