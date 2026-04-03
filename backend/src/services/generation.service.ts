import { Job } from 'bullmq';
import { ImageProviderFactory } from '../providers/image/ImageProviderFactory';
import { storageService } from '../services/storage.service';
import { imageJobRepository } from '../repositories/imageJob.repository';
import { storyRepository } from '../repositories/story.repository';
import { tokenService } from '../services/token.service';
import { jobEvents } from '../patterns/observer/JobEventEmitter';
import { processOutput } from '../utils/imageHelpers';
import { createLogger } from '../config/logger';
import {
  ImageJobData,
  ImageResult,
  ImageGenerationRequest,
  StyleTransferParams,
} from '../types/image.types';

const logger = createLogger('generation-service');

class GenerationService {
  async processJob(job: Job<ImageJobData>): Promise<ImageResult> {
    const { data } = job;
    const jobId = data.jobId!;

    try {
      // 1. Get the appropriate image provider
      // model may be "openai/dall-e-3" or just "openai" — extract the provider prefix
      const providerKey = data.model.split('/')[0];
      const provider = ImageProviderFactory.getProvider(providerKey);

      // 2. Report progress 10%
      await job.updateProgress(10);
      jobEvents.emitProgress(jobId, 10);

      // 3. Generate image based on job type
      let result: ImageResult;

      if (data.jobType === 'style-transfer' && provider.styleTransfer) {
        const styleParams: StyleTransferParams = {
          referenceImageUrl: data.referenceImageUrl!,
          style: data.style,
          strength: data.styleStrength ?? 0.5,
          prompt: data.prompt,
          negativePrompt: data.negativePrompt,
          model: data.model,
          width: data.width,
          height: data.height,
          format: data.format,
        };
        result = await provider.styleTransfer(styleParams);
      } else {
        const genRequest: ImageGenerationRequest = {
          prompt: data.enhancedPrompt || data.prompt,
          model: data.model,
          style: data.style,
          width: data.width,
          height: data.height,
          format: data.format,
          steps: data.steps,
          cfgScale: data.cfgScale,
          seed: data.seed,
          count: 1,
          outputFormat: data.outputFormat,
        };
        result = await provider.generateImage(genRequest);
      }

      // 4. Report progress 70%
      await job.updateProgress(70);
      jobEvents.emitProgress(jobId, 70);

      // 5. Post-process image
      const processedBuffer = await processOutput(
        result.buffer!,
        data.format,
        data.width,
        data.height,
      );

      // 6. Upload to S3
      const filename = `images/${data.userId}/${jobId}.${data.format}`;
      const imageUrl = await storageService.uploadToS3(processedBuffer, filename);

      // 7. Update job in DB
      await imageJobRepository.updateJobResult(jobId, {
        imageUrl,
        status: 'done',
        completedAt: new Date(),
        progress: 100,
      });

      // 8. Confirm token deduction (skip for admin jobs)
      if (!data.isAdminJob) {
        await tokenService.confirmDeduction(data.userId, data.tokenCost);
      }

      // 8b. Write imageUrl back to the story scene if this job belongs to one
      if (data.storyId && data.sceneIndex !== undefined) {
        await storyRepository.updateScene(data.storyId, data.sceneIndex, {
          imageUrl,
          status: 'done',
        });
      }

      // 9. Emit done event and report 100%
      await job.updateProgress(100);
      jobEvents.emitDone(jobId, imageUrl);

      logger.info('Job completed successfully', {
        jobId,
        userId: data.userId,
        model: data.model,
        imageUrl,
      });

      return { imageUrl };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      logger.error('Job processing failed', {
        jobId,
        userId: data.userId,
        error: errorMessage,
      });

      // Refund tokens on failure (skip for admin jobs)
      if (!data.isAdminJob) {
        await tokenService.refund(data.userId, data.tokenCost);
      }

      // Update job as failed
      await imageJobRepository.updateJobResult(jobId, {
        status: 'failed',
        errorMessage,
      });

      // Update story scene status if applicable
      if (data.storyId && data.sceneIndex !== undefined) {
        await storyRepository.updateScene(data.storyId, data.sceneIndex, {
          status: 'failed',
        });
      }

      // Emit failed event
      jobEvents.emitFailed(jobId, errorMessage);

      throw error;
    }
  }
}

export const generationService = new GenerationService();
