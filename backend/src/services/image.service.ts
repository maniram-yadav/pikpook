import { randomBytes } from 'crypto';
import { imageJobRepository, ImageJobFilter } from '../repositories/imageJob.repository';
import { tokenService } from '../services/token.service';
import { storageService } from '../services/storage.service';
import { imageQueue } from '../queue/imageQueue';
import { calculateTokenCost } from '../utils/tokenCost';
import { createLogger } from '../config/logger';
import { AppError } from '../middleware/errorHandler';
import {
  ImageGenerationRequest,
  ImageJobData,
  EnqueueResult,
  JobStatus,
} from '../types/image.types';
import { PaginationOptions, PaginatedResult } from '../repositories/base.repository';
import { IImageJobDocument } from '../models/ImageJob.model';

const logger = createLogger('image-service');

function generateShortId(): string {
  return randomBytes(4).toString('hex');
}

class ImageService {
  private async resolveIdentifier(requested?: string): Promise<string> {
    if (!requested || !requested.trim()) {
      let candidate = `img-${generateShortId()}`;
      while (await imageJobRepository.findByIdentifier(candidate)) {
        candidate = `img-${generateShortId()}`;
      }
      return candidate;
    }
    const base = requested.trim();
    if (!await imageJobRepository.findByIdentifier(base)) return base;
    let counter = 2;
    while (await imageJobRepository.findByIdentifier(`${base}-${counter}`)) counter++;
    return `${base}-${counter}`;
  }

  async enqueueJob(
    userId: string,
    params: ImageGenerationRequest,
    userRole: string = 'user',
    storyId?: string,
    sceneIndex?: number,
  ): Promise<EnqueueResult> {
    const isAdmin = userRole === 'admin';
    const count = params.count || 1;
    const costPerImage = isAdmin ? 0 : calculateTokenCost(params);
    const totalCost = costPerImage * count;

    if (!isAdmin) {
      // Validate balance
      await tokenService.validateSufficientBalance(userId, totalCost);

      // Optimistic deduction
      await tokenService.deduct(userId, totalCost, 'pending');

      logger.info('Tokens deducted optimistically', {
        userId,
        totalCost,
        count,
      });
    } else {
      logger.info('Admin job — skipping token balance check and deduction', {
        userId,
        count,
      });
    }

    try {
      // Create jobs in parallel
      const jobPromises = Array.from({ length: count }, async (_, i) => {
        const jobData: ImageJobData = {
          ...params,
          userId,
          tokenCost: costPerImage,
          isAdminJob: isAdmin,
          storyId,
          sceneIndex,
        };

        // Resolve unique identifier for this job
        const identifier = await this.resolveIdentifier(params.identifier);

        // Create DB document
        const imageJob = await imageJobRepository.create({
          userId: userId as any,
          identifier,
          status: 'queued',
          jobType: jobData.jobType ? jobData.jobType : 'text2image' as 'text2image',
          prompt: params.prompt,
          enhancedPrompt: params.enhancedPrompt ?? null,
          model: params.model,
          style: params.style,
          width: params.width,
          height: params.height,
          format: params.format,
          steps: params.steps,
          cfgScale: params.cfgScale,
          seed: params.seed ?? null,
          tokenCost: costPerImage,
          imageUrl: null,
          referenceImageUrl: null,
          styleStrength: null,
          errorMessage: null,
          progress: 0,
          bullJobId: '',
          storyId: storyId ? (storyId as any) : null,
          sceneIndex: sceneIndex ?? null,
          completedAt: null,
        } as Partial<IImageJobDocument>);

        // Add to BullMQ queue
        const bullJob = await imageQueue.add('generate', {
          ...jobData,
          jobId: imageJob._id.toString(),
        });

        // Update the DB record with the BullMQ job ID
        await imageJobRepository.updateById(imageJob._id.toString(), {
          bullJobId: bullJob.id,
        });

        logger.info('Job enqueued', {
          jobId: imageJob._id.toString(),
          bullJobId: bullJob.id,
          model: params.model,
          index: i,
        });

        return imageJob._id.toString();
      });

      const jobIds = await Promise.all(jobPromises);

      return {
        jobIds,
        estimatedCost: totalCost,
      };
    } catch (error) {
      logger.error('Failed to enqueue jobs', {
        userId,
        totalCost,
        error: (error as Error).message,
      });
      if (!isAdmin) {
        await tokenService.refund(userId, totalCost);
      }
      throw error;
    }
  }

  async getJobStatus(jobId: string, userId: string): Promise<JobStatus> {
    const job = await imageJobRepository.findById(jobId);

    if (!job) {
      throw new AppError('Job not found', 404, 'JOB_NOT_FOUND');
    }

    if (job.userId.toString() !== userId) {
      throw new AppError('Unauthorized access to job', 403, 'FORBIDDEN');
    }

    let imageUrl: string | undefined;
    if (job.imageUrl) {
      imageUrl = await storageService.getSignedUrlForStoredUrl(job.imageUrl);
    }

    return {
      status: job.status,
      progress: job.progress,
      imageUrl,
      errorMessage: job.errorMessage ?? undefined,
    };
  }

  async getUserHistory(
    userId: string,
    options: PaginationOptions,
    filter: ImageJobFilter = {},
  ): Promise<PaginatedResult<IImageJobDocument>> {
    const result = await imageJobRepository.findByUserIdWithFilter(userId, filter, options);

    await Promise.all(
      result.data.map(async (job) => {
        if (job.imageUrl) {
          job.imageUrl = await storageService.getSignedUrlForStoredUrl(job.imageUrl);
        }
      }),
    );

    return result;
  }

  async cancelJob(jobId: string, userId: string): Promise<void> {
    const job = await imageJobRepository.findById(jobId);

    if (!job) {
      throw new AppError('Job not found', 404, 'JOB_NOT_FOUND');
    }

    if (job.userId.toString() !== userId) {
      throw new AppError('Unauthorized access to job', 403, 'FORBIDDEN');
    }

    if (job.status !== 'queued') {
      throw new AppError(
        `Cannot cancel job with status "${job.status}". Only queued jobs can be cancelled.`,
        400,
        'INVALID_JOB_STATUS',
      );
    }

    await imageJobRepository.updateById(jobId, { status: 'cancelled' });

    // Refund tokens
    await tokenService.refund(userId, job.tokenCost);

    logger.info('Job cancelled and tokens refunded', {
      jobId,
      userId,
      refundedTokens: job.tokenCost,
    });
  }
}

export const imageService = new ImageService();
