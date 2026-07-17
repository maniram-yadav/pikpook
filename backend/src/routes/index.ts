import { Router, Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import ModelConfig from '../models/ModelConfig.model';
import authRoutes from './auth.routes';
import imageRoutes from './image.routes';
import promptRoutes from './prompt.routes';
import storyRoutes from './story.routes';
import walletRoutes from './wallet.routes';
import paymentRoutes from './payment.routes';
import videoRoutes from './video.routes';
import audioRoutes from './audio.routes';
import transactionRoutes from './paymentTransaction.routes';
import contactRoutes from './contact.routes';

const router = Router();

router.use('/api/auth', authRoutes);
router.use('/api/image', imageRoutes);
router.use('/api/prompt', promptRoutes);
router.use('/api/story', storyRoutes);
router.use('/api/wallet', walletRoutes);
router.use('/api/payment', paymentRoutes);
router.use('/api/video', videoRoutes);
router.use('/api/audio', audioRoutes);
router.use('/api/transactions', transactionRoutes);
router.use('/api/contact', contactRoutes);

// Config routes (inline)
const configRouter = Router();

configRouter.get(
  '/models',
  asyncHandler(async (_req: Request, res: Response) => {
    const models = await ModelConfig.find({ isActive: true }).lean();
    res.status(200).json({ success: true, data: models });
  }),
);

configRouter.get(
  '/styles',
  asyncHandler(async (_req: Request, res: Response) => {
    const models = await ModelConfig.find({ isActive: true }, 'supportedStyles').lean();
    const styles = [...new Set(models.flatMap((m) => m.supportedStyles))];
    res.status(200).json({ success: true, data: styles });
  }),
);

configRouter.get(
  '/pricing',
  asyncHandler(async (_req: Request, res: Response) => {
    const models = await ModelConfig.find(
      { isActive: true },
      'name displayName tokenCostTable',
    ).lean();
    res.status(200).json({ success: true, data: models });
  }),
);

router.use('/api/config', configRouter);

export default router;
