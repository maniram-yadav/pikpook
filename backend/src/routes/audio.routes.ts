import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/authenticate';
import { generationLimiter } from '../middleware/rateLimiter';
import * as audioController from '../controllers/audio.controller';

const router = Router();

const generateSchema = z.object({
  text:       z.string().min(1).max(5000),
  provider:   z.enum(['openai', 'elevenlabs', 'google']),
  voiceId:    z.string().min(1),
  emotion:    z.enum(['neutral', 'happy', 'sad', 'excited', 'calm', 'angry']).optional(),
  speed:      z.number().min(0.25).max(4.0).default(1.0),
  model:      z.string().min(1),
  identifier: z.string().regex(/^[a-zA-Z0-9_-]*$/).max(64).optional(),
});

router.post('/generate',             authenticate, validate(generateSchema), generationLimiter, audioController.enqueue);
router.get('/jobs',                  authenticate, audioController.getUserJobs);
router.get('/jobs/search',           authenticate, audioController.searchJobs);
router.get('/jobs/:jobId',           authenticate, audioController.getJobStatus);
router.get('/jobs/:jobId/download',  authenticate, audioController.downloadAudio);
router.get('/providers',             audioController.getProviderMeta);

export default router;
