import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { paymentTransactionService } from '../services/paymentTransaction.service';
import { AppError } from '../middleware/errorHandler';
import { createLogger } from '../config/logger';
import { WebhookPayload } from '../types/paymentTransaction.types';

const logger = createLogger('payment-transaction-controller');

// E.164: '+' followed by country code + subscriber number, 8-15 digits total.
const PHONE_REGEX = /^\+[1-9]\d{7,14}$/;

// ─── Authenticated endpoints ──────────────────────────────────────────────────

/**
 * POST /api/transactions/initiate
 * Body: { packageId: string }
 *
 * Creates a 'pending' transaction in Postgres then calls the payment provider
 * to create the intent.  Returns the idempotency key, transaction ID, and the
 * provider's client secret / order ID so the frontend can complete payment.
 */
const initiateTransaction = asyncHandler(async (req: Request, res: Response) => {
  const { packageId, customerPhone } = req.body as { packageId?: string; customerPhone?: string };
  if (!packageId) {
    throw new AppError('packageId is required', 400, 'VALIDATION_ERROR');
  }
  if (!customerPhone || !PHONE_REGEX.test(customerPhone.trim())) {
    throw new AppError(
      'A valid customerPhone including country code is required, e.g. +919876543210',
      400,
      'VALIDATION_ERROR',
    );
  }

  const ipAddress =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ??
    req.socket.remoteAddress;

  const result = await paymentTransactionService.initiateTransaction(
    req.user!.id,
    packageId,
    ipAddress,
    req.user!.email,
    customerPhone.trim(),
  );

  res.status(200).json({ success: true, data: result });
});

/**
 * GET /api/transactions
 * Query: ?status=&type=&limit=&offset=
 *
 * Returns paginated transaction history for the authenticated user.
 */
const listTransactions = asyncHandler(async (req: Request, res: Response) => {
  const limit  = Math.min(parseInt(req.query.limit  as string || '20', 10), 100);
  const offset = Math.max(parseInt(req.query.offset as string || '0',  10), 0);

  const result = await paymentTransactionService.getHistory({
    userId: req.user!.id,
    status: req.query.status as string | undefined as never,
    type:   req.query.type   as string | undefined as never,
    limit,
    offset,
  });

  res.status(200).json({ success: true, data: result });
});

/**
 * GET /api/transactions/:id
 *
 * Fetches a single transaction owned by the authenticated user.
 */
const getTransaction = asyncHandler(async (req: Request, res: Response) => {
  const tx = await paymentTransactionService.getTransaction(req.params.id, req.user!.id);
  res.status(200).json({ success: true, data: tx });
});

// ─── Webhook endpoints (no auth, publicly accessible) ────────────────────────

/**
 * POST /api/transactions/webhook
 *
 * Generic webhook endpoint.  Accepts a JSON body matching WebhookPayload and
 * an optional HMAC-SHA256 signature in the `x-webhook-signature` header.
 *
 * Example body:
 * {
 *   "idempotencyKey": "...",   // OR
 *   "paymentId": "pi_xxx",     // at least one identifier required
 *   "status": "completed",     // completed | failed | cancelled | refunded | processing
 *   "provider": "stripe",
 *   "metadata": {}
 * }
 */
const handleWebhook = asyncHandler(async (req: Request, res: Response) => {
  const body      = req.body as WebhookPayload;
  const signature = req.headers['x-webhook-signature'] as string | undefined;

  if (!body.idempotencyKey && !body.paymentId && !body.paymentIntentId) {
    throw new AppError(
      'At least one of idempotencyKey, paymentId, or paymentIntentId is required',
      400,
      'VALIDATION_ERROR',
    );
  }

  if (!body.status) {
    throw new AppError('status is required', 400, 'VALIDATION_ERROR');
  }

  const rawBody = JSON.stringify(req.body);
  const result  = await paymentTransactionService.handleWebhook(body, rawBody, signature);

  res.status(200).json({ success: true, data: result });
});

/**
 * POST /api/transactions/webhook/stripe
 * Verifies Stripe signature then processes the event.
 */
const handleStripeWebhook = asyncHandler(async (req: Request, res: Response) => {
  const signature = req.headers['stripe-signature'] as string;
  if (!signature) {
    throw new AppError('Missing stripe-signature header', 400, 'VALIDATION_ERROR');
  }

  await paymentTransactionService.handleStripeWebhook(req.body, signature);
  res.status(200).json({ success: true, data: { received: true } });
});

/**
 * POST /api/transactions/webhook/razorpay
 * Verifies Razorpay signature then processes the event.
 */
const handleRazorpayWebhook = asyncHandler(async (req: Request, res: Response) => {
  const signature = req.headers['x-razorpay-signature'] as string;
  if (!signature) {
    throw new AppError('Missing x-razorpay-signature header', 400, 'VALIDATION_ERROR');
  }

  await paymentTransactionService.handleRazorpayWebhook(req.body, signature);
  res.status(200).json({ success: true, data: { received: true } });
});

/**
 * POST /api/transactions/webhook/cashfree
 *
 * Verifies the `x-webhook-signature`/`x-webhook-timestamp` headers then
 * processes the event. Always responds 200 (even on internal failure) so
 * Cashfree doesn't retry-storm the endpoint — failures are logged instead.
 */
const handleCashfreeWebhook = asyncHandler(async (req: Request, res: Response) => {
  const signature = req.headers['x-webhook-signature'] as string | undefined;
  const timestamp = req.headers['x-webhook-timestamp'] as string | undefined;
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body);
  logger.info("cashfree webhook api called.")
  try {
    if (!signature || !timestamp) {
      throw new AppError('Missing Cashfree webhook signature headers', 400, 'VALIDATION_ERROR');
    }
    await paymentTransactionService.handleCashfreeWebhook(rawBody, signature, timestamp, rawBody);
  } catch (err) {
    logger.error('Cashfree webhook processing failed', { error: (err as Error).message });
  }

  res.status(200).json({ success: true, data: { received: true } });
});

/**
 * GET /api/transactions/callback/cashfree
 *
 * Called server-to-server by the frontend's `/api/payment/cashfree/callback`
 * route proxy (not hit directly by the browser — Cashfree's return_url points
 * at the frontend so the frontend owns the eventual browser redirect). Re-
 * verifies the order status live against Cashfree's API and reports the
 * outcome as JSON.
 */
const cashfreeCallback = asyncHandler(async (req: Request, res: Response) => {
  const transactionId = req.query.transactionId as string;
  const orderId = (req.query.order_id as string) || transactionId;

  let status: 'completed' | 'failed' = 'failed';
  try {
    const result = await paymentTransactionService.verifyCashfreeCallback(transactionId, orderId);
    status = result.status;
  } catch (err) {
    logger.error('Cashfree callback verification failed', {
      error: (err as Error).message,
      transactionId,
      orderId,
    });
  }
  logger.info('cashfree callback result', { transactionId, status });
  res.status(200).json({ success: true, data: { status, transactionId } });
});

export {
  initiateTransaction,
  listTransactions,
  getTransaction,
  handleWebhook,
  handleStripeWebhook,
  handleRazorpayWebhook,
  handleCashfreeWebhook,
  cashfreeCallback,
};
