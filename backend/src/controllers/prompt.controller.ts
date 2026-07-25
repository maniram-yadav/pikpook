import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { promptService } from '../services/prompt.service';
import { tokenService } from '../services/token.service';

const MIN_BALANCE_REQUIRED = 1;

const enhance = asyncHandler(async (req: Request, res: Response) => {
  await tokenService.validateSufficientBalance(req.user!.id, MIN_BALANCE_REQUIRED);

  const enhancedPrompt = await promptService.enhancePrompt(
    req.body.prompt,
    req.body.style,
    req.body.targetModel,
  );
  res.status(200).json({ success: true, data: { enhancedPrompt } });
});

const enhanceAudio = asyncHandler(async (req: Request, res: Response) => {
  await tokenService.validateSufficientBalance(req.user!.id, MIN_BALANCE_REQUIRED);

  const enhancedText = await promptService.enhanceAudioText(req.body.text);
  res.status(200).json({ success: true, data: { enhancedText } });
});

export { enhance, enhanceAudio };
