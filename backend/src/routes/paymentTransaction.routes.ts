import { Router } from 'express';
import express from 'express';
import { authenticate } from '../middleware/authenticate';
import * as ctrl from '../controllers/paymentTransaction.controller';

const router = Router();

// ─── Authenticated routes ─────────────────────────────────────────────────────

/** Initiate a recharge: pre-creates a pending transaction then calls provider */
router.post('/initiate', authenticate, ctrl.initiateTransaction);

/** Paginated history for the signed-in user */
router.get('/', authenticate, ctrl.listTransactions);

/** Single transaction detail */
router.get('/:id', authenticate, ctrl.getTransaction);

// ─── Webhook routes (no auth — verified by signature) ────────────────────────

/**
 * Generic webhook – accepts any provider's event.
 * Body must contain at least one identifier (idempotencyKey | paymentId | paymentIntentId)
 * and a `status` field.
 * Optional HMAC-SHA256 signature in `x-webhook-signature` header.
 */
router.post('/webhook', express.json(), ctrl.handleWebhook);

/** Stripe-specific webhook – verifies stripe-signature header */
router.post(
  '/webhook/stripe',
  express.raw({ type: 'application/json' }),
  ctrl.handleStripeWebhook,
);

/** Razorpay-specific webhook – verifies x-razorpay-signature header */
router.post('/webhook/razorpay', ctrl.handleRazorpayWebhook);

/**
 * Cashfree-specific webhook – verifies x-webhook-signature/x-webhook-timestamp
 * headers over the raw body (required for HMAC verification).
 */
router.post(
  '/webhook/cashfree',
  express.raw({ type: 'application/json' }),
  ctrl.handleCashfreeWebhook,
);

/**
 * Cashfree return_url – browser redirect after hosted checkout. Public
 * (no auth), re-verifies order status server-side before redirecting.
 */
router.get('/callback/cashfree', ctrl.cashfreeCallback);

export default router;
