import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { paymentTransactionRepository } from '../repositories/paymentTransaction.repository.factory';
import { PaymentProviderFactory } from '../providers/payment/PaymentProviderFactory';
import { tokenService } from './token.service';
import { config } from '../config';
import { createLogger } from '../config/logger';
import { AppError } from '../middleware/errorHandler';
import {
  PaymentTransaction,
  InitiateTransactionResult,
  TransactionListResult,
  ListTransactionsOptions,
  WebhookPayload,
} from '../types/paymentTransaction.types';
import { RechargePackage } from '../types/payment.types';

const logger = createLogger('payment-transaction-service');

const RECHARGE_PACKAGES: RechargePackage[] = [
  { id: 'starter', name: 'Starter', priceUsd: 499,  tokens: 550,  bonusPercent: 0  },
  { id: 'creator', name: 'Creator', priceUsd: 1499, tokens: 1750, bonusPercent: 17 },
  { id: 'pro',     name: 'Pro',     priceUsd: 2999, tokens: 3800, bonusPercent: 27 },
  { id: 'studio',  name: 'Studio',  priceUsd: 5999, tokens: 8000, bonusPercent: 38 },
];

class PaymentTransactionService {
  getPackages(): RechargePackage[] {
    return RECHARGE_PACKAGES;
  }

  /**
   * Step 1 of the payment flow.
   *
   * Creates a 'pending' transaction record in PostgreSQL BEFORE the payment
   * intent is sent to the provider.  Returns the idempotency key so the
   * client can correlate the pending record with the eventual webhook event.
   */
  async initiateTransaction(
    userId: string,
    packageId: string,
    ipAddress?: string,
    userEmail?: string,
    customerPhone?: string,
  ): Promise<InitiateTransactionResult & { providerData: unknown }> {
    const pkg = RECHARGE_PACKAGES.find((p) => p.id === packageId);
    if (!pkg) {
      throw new AppError('Invalid package ID', 400, 'INVALID_PACKAGE');
    }

    const idempotencyKey = uuidv4();

    // 1. Pre-create the transaction so we have a record regardless of what
    //    happens with the payment provider call.
    const tx = await paymentTransactionRepository.create({
      idempotencyKey,
      userId,
      type:        'recharge',
      amountUsd:   pkg.priceUsd,
      tokens:      pkg.tokens,
      packageId:   pkg.id,
      description: `Recharge – ${pkg.name} package (${pkg.tokens.toLocaleString()} tokens)`,
      metadata:    { packageName: pkg.name, bonusPercent: pkg.bonusPercent, customerPhone },
      ipAddress,
    });

    // 2. Create the payment intent at the provider.
    const provider = PaymentProviderFactory.getProvider(config.paymentProvider);
    let providerData: unknown;
    try {
      logger.error("creating payment intent for provider ")
      providerData = await provider.createPaymentIntent({
        amountUsd: pkg.priceUsd,
        userId,
        metadata: {
          idempotencyKey,
          transactionId: tx.id,
          packageId:     pkg.id,
          tokens:        String(pkg.tokens),
          userId,
          ...(userEmail ? { userEmail } : {}),
          ...(customerPhone ? { customerPhone } : {}),
        },
      });
    } catch (err) {
      // Mark as failed if provider is unreachable so the record is consistent.
      await paymentTransactionRepository.updateStatus(tx.id, {
        status:       'failed',
        errorMessage: (err as Error).message,
      });
      throw err;
    }

    // 3. Attach provider IDs to the transaction record.
    const intent = providerData as { id: string };
    await paymentTransactionRepository.attachPaymentIntent(
      tx.id,
      intent.id,
      config.paymentProvider,
    );

    logger.info('Transaction initiated', {
      transactionId:  tx.id,
      idempotencyKey,
      userId,
      packageId,
      amountUsd:      pkg.priceUsd,
      providerIntent: intent.id,
    });

    return {
      transactionId:  tx.id,
      idempotencyKey,
      status:         'processing',
      providerData,
    };
  }

  /**
   * Fetch a single transaction by ID (scoped to the requesting user).
   */
  async getTransaction(id: string, userId: string): Promise<PaymentTransaction> {
    const tx = await paymentTransactionRepository.findById(id);
    if (!tx) {
      throw new AppError('Transaction not found', 404, 'TRANSACTION_NOT_FOUND');
    }
    if (tx.userId !== userId) {
      throw new AppError('Forbidden', 403, 'FORBIDDEN');
    }
    return tx;
  }

  /**
   * Paginated history for a user.
   */
  async getHistory(options: ListTransactionsOptions): Promise<TransactionListResult> {
    return paymentTransactionRepository.list(options);
  }

  /**
   * Generic webhook handler.
   *
   * Accepts a POST body with the shape defined in WebhookPayload.
   * Optionally verifies an HMAC-SHA256 signature when POSTGRES_WEBHOOK_SECRET
   * is configured, to prevent spoofed webhook calls.
   *
   * On success the transaction status is updated and, if the new status is
   * 'completed', tokens are credited to the user via the existing tokenService.
   */
  async handleWebhook(
    body: WebhookPayload,
    rawBody: Buffer | string,
    signature?: string,
  ): Promise<{ processed: boolean; transactionId?: string }> {
    // ── Optional signature verification ──────────────────────────────────────
   logger.info('verifying webhook signature for transactionId ');
    if (config.postgres.webhookSecret && signature) {
      const expected = crypto
        .createHmac('sha256', config.postgres.webhookSecret)
        .update(typeof rawBody === 'string' ? rawBody : rawBody)
        .digest('hex');
      if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
        logger.error('Invalid webhook signature', 401, 'INVALID_SIGNATURE');
        throw new AppError('Invalid webhook signature', 401, 'INVALID_SIGNATURE');
      }
    }

    // ── Locate the transaction ────────────────────────────────────────────────
    let tx: PaymentTransaction | null = null;

    if (body.idempotencyKey) {
      tx = await paymentTransactionRepository.findByIdempotencyKey(body.idempotencyKey);
    }
    if (!tx && (body.paymentId || body.paymentIntentId)) {
      tx = await paymentTransactionRepository.findByPaymentId(
        (body.paymentId ?? body.paymentIntentId)!,
      );
    }

    if (!tx) {
      logger.warn('Webhook received for unknown transaction', { body });
      return { processed: false };
    }

    // ── Guard against re-processing terminal states ───────────────────────────
    if (tx.status === 'completed' || tx.status === 'refunded') {
      logger.info('Webhook ignored – transaction already terminal', {
        transactionId: tx.id,
        status: tx.status,
      });
      return { processed: true, transactionId: tx.id };
    }

    // ── Map incoming status ───────────────────────────────────────────────────
    const newStatus = body.status;

    await paymentTransactionRepository.updateStatus(tx.id, {
      status:          newStatus,
      paymentId:       body.paymentId,
      paymentIntentId: body.paymentIntentId,
      paymentProvider: body.provider,
      errorMessage:    body.errorMessage,
      webhookPayload:  body as unknown as Record<string, unknown>,
    });

    logger.info('Transaction status updated via webhook', {
      transactionId:  tx.id,
      previousStatus: tx.status,
      newStatus,
    });

    // ── Credit tokens on successful payment ──────────────────────────────────
    if (newStatus === 'completed') {
      const tokens = tx.tokens ?? this.tokensFromUsd(tx.amountUsd ?? 0);
      await tokenService.credit(tx.userId, tokens, tx.id);
      logger.info('Tokens credited after successful payment', {
        transactionId: tx.id,
        userId:        tx.userId,
        tokens,
      });
    }

    return { processed: true, transactionId: tx.id };
  }

  /**
   * Provider-specific webhook handlers that delegate to the existing
   * PaymentProvider.verifyWebhook() and then call handleWebhook().
   */
  async handleStripeWebhook(payload: unknown, signature: string): Promise<void> {
    const provider = PaymentProviderFactory.getProvider('stripe');
    const event = await provider.verifyWebhook(payload, signature);

    await this.handleWebhook(
      {
        paymentId:  event.paymentId,
        status:     event.type === 'payment.success' ? 'completed' : 'failed',
        provider:   'stripe',
      },
      JSON.stringify(payload),
    );
  }

  async handleRazorpayWebhook(payload: unknown, signature: string): Promise<void> {
    const provider = PaymentProviderFactory.getProvider('razorpay');
    const event = await provider.verifyWebhook(payload, signature);

    await this.handleWebhook(
      {
        paymentId: event.paymentId,
        status:    event.type === 'payment.success' ? 'completed' : 'failed',
        provider:  'razorpay',
      },
      JSON.stringify(payload),
    );
  }

  /**
   * Async server-to-server webhook. Cashfree signs `${timestamp}.${rawBody}`,
   * so the raw headers are passed through to the provider for verification.
   */
  async handleCashfreeWebhook(
    payload: unknown,
    signature: string,
    timestamp: string,
    rawBody: string,
  ): Promise<void> {
    const provider = PaymentProviderFactory.getProvider('cashfree');
    const event = await provider.verifyWebhook(payload, signature, timestamp);

    // Cashfree's order_id is our own transaction id (see
    // CashfreeProvider.createPaymentIntent), stored in payment_intent_id at
    // initiation time — that's the reliable lookup key here, not the
    // gateway's own cf_payment_id, which we only retain for audit purposes.
    const orderId = event.metadata.orderId as string;

    await this.handleWebhook(
      {
        paymentIntentId: orderId,
        status:          event.type === 'payment.success' ? 'completed' : 'failed',
        provider:        'cashfree',
        metadata:        { ...event.metadata, cfPaymentId: event.paymentId },
      },
      rawBody,
    );
  }

  /**
   * Browser return_url target after Cashfree's hosted checkout. The redirect
   * query params are never trusted directly — the order status is re-fetched
   * live from Cashfree's API before the transaction is updated.
   */
  async verifyCashfreeCallback(
    transactionId: string,
    orderId: string,
  ): Promise<{ status: 'completed' | 'failed'; transactionId?: string }> {
    const provider = PaymentProviderFactory.getProvider('cashfree');
    if (!provider.verifyOrderStatus) {
      throw new AppError('Cashfree provider does not support order status verification', 500, 'PROVIDER_UNSUPPORTED');
    }
    logger.info('verifying cashfree order for TransactionID,OrderID ',transactionId,orderId);
    const event = await provider.verifyOrderStatus(orderId);
    if (!event) {
      return { status: 'failed', transactionId };
    }
    logger.info("Ordre Event for Order Id ",orderId,event)
    // `orderId` was set to the transaction's own id at creation time
    // (see CashfreeProvider.createPaymentIntent), so it lives in the
    // payment_intent_id column — that's the lookup key, not `event.paymentId`
    // (Cashfree's own order/payment id), which is only kept for audit purposes.
    const result = await this.handleWebhook(
      {
        paymentIntentId: orderId,
        status:          event.type === 'payment.success' ? 'completed' : 'failed',
        provider:        'cashfree',
        metadata:        { ...event.metadata, cfPaymentId: event.paymentId },
      },
      JSON.stringify(event),
    );
    logger.info('Handle webhook Signature verification status ',result)
    return {
      status:         event.type === 'payment.success' ? 'completed' : 'failed',
      transactionId:  result.transactionId,
    };
  }

  private tokensFromUsd(amountUsd: number): number {
    const pkg = RECHARGE_PACKAGES.find((p) => p.priceUsd === amountUsd);
    return pkg ? pkg.tokens : Math.floor(amountUsd * config.tokensPerUsd);
  }
}

export const paymentTransactionService = new PaymentTransactionService();
