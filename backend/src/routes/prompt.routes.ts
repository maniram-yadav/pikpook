import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/authenticate';
import * as promptController from '../controllers/prompt.controller';

const router = Router();

const enhanceSchema = z.object({
  prompt: z.string().min(1),
  style: z.string().optional(),
  targetModel: z.string().optional(),
});

const enhanceAudioSchema = z.object({
  text: z.string().min(1).max(5000),
});

router.post('/enhance', authenticate, validate(enhanceSchema), promptController.enhance);
router.post('/enhance-audio', authenticate, validate(enhanceAudioSchema), promptController.enhanceAudio);

export default router;
