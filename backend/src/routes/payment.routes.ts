import { Router } from 'express';
import express from 'express';
import { authenticate } from '../middleware/authenticate';
import * as paymentController from '../controllers/payment.controller';

const router = Router();

router.post('/recharge/initiate', authenticate, paymentController.initiateRecharge);
router.post('/recharge/verify', authenticate, paymentController.verifyPayment);
router.post('/webhooks/stripe', express.raw({ type: 'application/json' }), paymentController.stripeWebhook);
router.post('/webhooks/razorpay', paymentController.razorpayWebhook);

export default router;
