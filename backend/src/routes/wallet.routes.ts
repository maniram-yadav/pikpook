import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import * as walletController from '../controllers/wallet.controller';

const router = Router();

router.get('/balance', authenticate, walletController.getBalance);
router.get('/transactions', authenticate, walletController.getTransactions);
router.get('/packages', walletController.getPackages);

export default router;
