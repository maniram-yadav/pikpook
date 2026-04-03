import { Router } from 'express';
import { z } from 'zod';
import multer, { memoryStorage } from 'multer';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/authenticate';
import { generationLimiter } from '../middleware/rateLimiter';
import * as imageController from '../controllers/image.controller';

const router = Router();

const generateSchema = z.object({
  prompt: z.string().min(1).max(2000),
  model: z.string(),
  style: z.string().optional(),
  width: z.number().int().min(256).max(2048).default(1024),
  height: z.number().int().min(256).max(2048).default(1024),
  format: z.enum(['png', 'jpeg', 'webp']).default('png'),
  steps: z.number().int().min(1).max(100).default(30),
  cfgScale: z.number().min(1).max(20).default(7),
  seed: z.number().optional(),
  count: z.number().int().min(1).max(8).default(1),
});

const upload = multer({
  storage: memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.post('/generate', authenticate, validate(generateSchema), generationLimiter, imageController.generate);
router.get('/jobs/:jobId', authenticate, imageController.getJobStatus);
router.get('/jobs/:jobId/stream', authenticate, imageController.streamJob);
router.get('/jobs/:jobId/download', authenticate, imageController.downloadImage);
router.get('/history', authenticate, imageController.getHistory);
router.delete('/jobs/:jobId', authenticate, imageController.cancelJob);
router.post('/style-transfer', authenticate, upload.single('image'), imageController.styleTransfer);
router.post('/upload', authenticate, upload.single('image'), imageController.uploadImage);

export default router;
