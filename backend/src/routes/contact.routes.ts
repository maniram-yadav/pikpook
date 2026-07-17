import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { contactLimiter } from '../middleware/rateLimiter';
import * as contactController from '../controllers/contact.controller';

const router = Router();

const contactSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  reason: z.string().optional(),
  message: z.string().min(10),
});

router.post('/', contactLimiter, validate(contactSchema), contactController.submit);

export default router;
