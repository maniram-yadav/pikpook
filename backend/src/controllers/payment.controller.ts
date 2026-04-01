import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { paymentService } from '../services/payment.service';

const initiateRecharge = asyncHandler(async (req: Request, res: Response) => {
  const data = await paymentService.initiateRecharge(req.user!.id, req.body.packageId);
  res.status(200).json({ success: true, data });
});

const stripeWebhook = asyncHandler(async (req: Request, res: Response) => {
  await paymentService.handleWebhook(
    'stripe',
    req.body,
    req.headers['stripe-signature'] as string,
  );
  res.status(200).json({ success: true, data: { received: true } });
});

const razorpayWebhook = asyncHandler(async (req: Request, res: Response) => {
  await paymentService.handleWebhook(
    'razorpay',
    req.body,
    req.headers['x-razorpay-signature'] as string,
  );
  res.status(200).json({ success: true, data: { received: true } });
});

const verifyPayment = asyncHandler(async (req: Request, res: Response) => {
  await paymentService.handleWebhook('razorpay', req.body, req.body.razorpay_signature);
  res.status(200).json({ success: true, data: { verified: true } });
});

export { initiateRecharge, stripeWebhook, razorpayWebhook, verifyPayment };
