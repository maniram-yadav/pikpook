import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/authenticate';
import * as videoController from '../controllers/video.controller';

const router = Router();

const textOverlaySchema = z.object({
  text: z.string().max(200),
  position: z.enum([
    'top-left','top-center','top-right',
    'center-left','center','center-right',
    'bottom-left','bottom-center','bottom-right',
  ]),
  style: z.enum(['normal','bold','italic','bold-italic']).default('bold'),
  fontSize: z.number().int().min(12).max(96).default(24),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#ffffff'),
});

const generateSchema = z.object({
  jobType: z.enum(['text2video','image2video']),
  prompt: z.string().min(1).max(2000),
  model: z.string().min(1),
  style: z.string().optional(),
  width: z.number().int().min(256).max(3840).default(1280),
  height: z.number().int().min(256).max(2160).default(720),
  duration: z.number().int().min(1).max(60).default(5),
  fps: z.number().int().min(12).max(60).default(24),
  sourceImageUrl: z.string().url().optional(),
  identifier: z.string().max(64).regex(/^[a-zA-Z0-9_-]*$/).optional(),
  textOverlay: textOverlaySchema.optional(),
});

router.post('/generate', authenticate, validate(generateSchema), videoController.enqueue);
router.get('/jobs', authenticate, videoController.getUserJobs);
router.get('/jobs/search', authenticate, videoController.searchJobs);
router.get('/jobs/:jobId', authenticate, videoController.getJobStatus);
router.get('/jobs/:jobId/download', authenticate, videoController.downloadVideo);
router.delete('/jobs/:jobId', authenticate, videoController.cancelJob);
router.get('/providers', authenticate, videoController.getProviderMeta);

export default router;
