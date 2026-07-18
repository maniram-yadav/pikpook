import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { emailService } from '../services/email.service';

const submit = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, reason, message } = req.body;
  await emailService.sendContactUsEmail(name, email, reason, message);
  res.status(200).json({ success: true, data: { message: 'Message sent' } });
});

export { submit };
