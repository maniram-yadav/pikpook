import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { tokenService } from '../services/token.service';
import { paymentService } from '../services/payment.service';
import { parsePaginationQuery } from '../utils/pagination';

const getBalance = asyncHandler(async (req: Request, res: Response) => {
  const balance = await tokenService.getBalance(req.user!.id);
  res.status(200).json({ success: true, data: { balance } });
});

const getTransactions = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePaginationQuery(req.query as Record<string, string>);
  const type = req.query.type as string | undefined;
  const data = await tokenService.getTransactionHistory(req.user!.id, {
    ...pagination,
    type,
  });
  res.status(200).json({ success: true, data });
});

const getPackages = asyncHandler(async (_req: Request, res: Response) => {
  const data = paymentService.getPackages();
  res.status(200).json({ success: true, data });
});

export { getBalance, getTransactions, getPackages };
