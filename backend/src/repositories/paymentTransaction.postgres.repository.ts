import { pgPool } from '../config/postgres';
import { IPaymentTransactionRepository } from './paymentTransaction.repository.interface';
import {
  PaymentTransaction,
  CreateTransactionParams,
  UpdateTransactionStatusParams,
  ListTransactionsOptions,
  TransactionListResult,
} from '../types/paymentTransaction.types';

// ─── Row mapper ───────────────────────────────────────────────────────────────

function rowToTransaction(row: Record<string, unknown>): PaymentTransaction {
  return {
    id:                 row.id as string,
    idempotencyKey:     row.idempotency_key as string,
    userId:             row.user_id as string,
    type:               row.type as PaymentTransaction['type'],
    status:             row.status as PaymentTransaction['status'],
    amountUsd:          row.amount_usd != null ? Number(row.amount_usd) : null,
    tokens:             row.tokens != null ? Number(row.tokens) : null,
    paymentProvider:    (row.payment_provider as string) ?? null,
    paymentId:          (row.payment_id as string) ?? null,
    paymentIntentId:    (row.payment_intent_id as string) ?? null,
    packageId:          (row.package_id as string) ?? null,
    description:        row.description as string,
    metadata:           (row.metadata as Record<string, unknown>) ?? {},
    webhookReceivedAt:  row.webhook_received_at ? new Date(row.webhook_received_at as string) : null,
    webhookPayload:     (row.webhook_payload as Record<string, unknown>) ?? null,
    errorMessage:       (row.error_message as string) ?? null,
    ipAddress:          (row.ip_address as string) ?? null,
    createdAt:          new Date(row.created_at as string),
    updatedAt:          new Date(row.updated_at as string),
  };
}

// ─── Repository ───────────────────────────────────────────────────────────────

export class PostgresPaymentTransactionRepository implements IPaymentTransactionRepository {
  /**
   * Pre-create a transaction with 'pending' status before the payment intent
   * is sent to the provider. The idempotency key ties the record to the
   * provider response and any subsequent webhook event.
   */
  async create(params: CreateTransactionParams): Promise<PaymentTransaction> {
    const { rows } = await pgPool.query(
      `INSERT INTO payment_transactions (
         idempotency_key, user_id, type, status,
         amount_usd, tokens,
         payment_provider, payment_id, payment_intent_id, package_id,
         description, metadata, ip_address
       ) VALUES ($1,$2,$3,'pending',$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        params.idempotencyKey,
        params.userId,
        params.type,
        params.amountUsd ?? null,
        params.tokens ?? null,
        params.paymentProvider ?? null,
        params.paymentId ?? null,
        params.paymentIntentId ?? null,
        params.packageId ?? null,
        params.description,
        JSON.stringify(params.metadata ?? {}),
        params.ipAddress ?? null,
      ],
    );
    return rowToTransaction(rows[0]);
  }

  /** Find by idempotency key (used to guard against duplicate initiations). */
  async findByIdempotencyKey(key: string): Promise<PaymentTransaction | null> {
    const { rows } = await pgPool.query(
      'SELECT * FROM payment_transactions WHERE idempotency_key = $1',
      [key],
    );
    return rows.length ? rowToTransaction(rows[0]) : null;
  }

  /** Find by provider-side payment ID (e.g. Stripe PaymentIntent ID). */
  async findByPaymentId(paymentId: string): Promise<PaymentTransaction | null> {
    const { rows } = await pgPool.query(
      `SELECT * FROM payment_transactions
       WHERE payment_id = $1 OR payment_intent_id = $1
       ORDER BY created_at DESC LIMIT 1`,
      [paymentId],
    );
    return rows.length ? rowToTransaction(rows[0]) : null;
  }

  async findById(id: string): Promise<PaymentTransaction | null> {
    const { rows } = await pgPool.query(
      'SELECT * FROM payment_transactions WHERE id = $1',
      [id],
    );
    return rows.length ? rowToTransaction(rows[0]) : null;
  }

  /** Paginated list with optional filters. */
  async list(options: ListTransactionsOptions): Promise<TransactionListResult> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (options.userId) {
      conditions.push(`user_id = $${idx++}`);
      values.push(options.userId);
    }
    if (options.status) {
      conditions.push(`status = $${idx++}`);
      values.push(options.status);
    }
    if (options.type) {
      conditions.push(`type = $${idx++}`);
      values.push(options.type);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const limit  = Math.min(options.limit ?? 20, 100);
    const offset = options.offset ?? 0;

    const [{ rows }, countResult] = await Promise.all([
      pgPool.query(
        `SELECT * FROM payment_transactions ${where}
         ORDER BY created_at DESC
         LIMIT $${idx} OFFSET $${idx + 1}`,
        [...values, limit, offset],
      ),
      pgPool.query(
        `SELECT COUNT(*)::int AS total FROM payment_transactions ${where}`,
        values,
      ),
    ]);

    return {
      transactions: rows.map(rowToTransaction),
      total:  countResult.rows[0].total as number,
      limit,
      offset,
    };
  }

  /**
   * Update the status of a transaction and record the webhook payload.
   * Called by the webhook handler after verifying the event.
   */
  async updateStatus(
    id: string,
    params: UpdateTransactionStatusParams,
  ): Promise<PaymentTransaction> {
    const sets: string[] = ['status = $2'];
    const values: unknown[] = [id, params.status];
    let idx = 3;

    if (params.paymentId !== undefined) {
      sets.push(`payment_id = $${idx++}`);
      values.push(params.paymentId);
    }
    if (params.paymentIntentId !== undefined) {
      sets.push(`payment_intent_id = $${idx++}`);
      values.push(params.paymentIntentId);
    }
    if (params.paymentProvider !== undefined) {
      sets.push(`payment_provider = $${idx++}`);
      values.push(params.paymentProvider);
    }
    if (params.errorMessage !== undefined) {
      sets.push(`error_message = $${idx++}`);
      values.push(params.errorMessage);
    }
    if (params.webhookPayload !== undefined) {
      sets.push(`webhook_payload = $${idx++}`);
      sets.push(`webhook_received_at = NOW()`);
      values.push(JSON.stringify(params.webhookPayload));
    }

    const { rows } = await pgPool.query(
      `UPDATE payment_transactions SET ${sets.join(', ')} WHERE id = $1 RETURNING *`,
      values,
    );
    return rowToTransaction(rows[0]);
  }

  /** Attach provider IDs to a pending transaction after intent creation. */
  async attachPaymentIntent(
    id: string,
    paymentIntentId: string,
    paymentProvider: string,
    paymentId?: string,
  ): Promise<PaymentTransaction> {
    const { rows } = await pgPool.query(
      `UPDATE payment_transactions
       SET payment_intent_id = $2,
           payment_provider   = $3,
           payment_id         = COALESCE($4, payment_id),
           status             = 'processing'
       WHERE id = $1
       RETURNING *`,
      [id, paymentIntentId, paymentProvider, paymentId ?? null],
    );
    return rowToTransaction(rows[0]);
  }
}

export const postgresPaymentTransactionRepository = new PostgresPaymentTransactionRepository();
