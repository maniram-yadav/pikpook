import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { promptService } from '../services/prompt.service';

const enhance = asyncHandler(async (req: Request, res: Response) => {
  const enhancedPrompt = await promptService.enhancePrompt(
    req.body.prompt,
    req.body.style,
    req.body.targetModel,
  );
  res.status(200).json({ success: true, data: { enhancedPrompt } });
});

export { enhance };
