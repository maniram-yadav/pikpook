import { randomBytes } from 'crypto';
import { videoJobRepository, VideoJobFilter } from '../repositories/videoJob.repository';
import { tokenService } from '../services/token.service';
import { storageService } from '../services/storage.service';
import { videoQueue } from '../queue/videoQueue';
import { createLogger } from '../config/logger';
import { AppError } from '../middleware/errorHandler';
import { IVideoJobDocument } from '../models/VideoJob.model';
import {
  VideoGenerationRequest,
  VideoEnqueueResult,
  VideoJobStatus,
} from '../types/video.types';
import { PaginationOptions, PaginatedResult } from '../repositories/base.repository';

const logger = createLogger('video-service');

function generateShortId(): string {
  return randomBytes(4).toString('hex'); // 8 hex chars
}

const TOKENS_PER_SECOND = 15;

class VideoService {
  private async resolveIdentifier(requestedId?: string): Promise<string> {
    if (!requestedId || requestedId.trim() === '') {
      // Auto-generate until unique
      let candidate = `vid-${generateShortId()}`;
      while (await videoJobRepository.findByIdentifier(candidate)) {
        candidate = `vid-${generateShortId()}`;
      }
      return candidate;
    }

    const base = requestedId.trim();
    const existing = await videoJobRepository.findByIdentifier(base);
    if (!existing) return base;

    // Identifier taken — find next available counter suffix
    let counter = 2;
    while (await videoJobRepository.findByIdentifier(`${base}-${counter}`)) {
      counter++;
    }
    return `${base}-${counter}`;
  }

  async enqueueJob(
    userId: string,
    params: VideoGenerationRequest,
    userRole: string = 'user',
  ): Promise<VideoEnqueueResult> {
    const isAdmin = userRole === 'admin';
    const tokenCost = isAdmin ? 0 : params.duration * TOKENS_PER_SECOND;

    if (!isAdmin) {
      await tokenService.validateSufficientBalance(userId, tokenCost);
      await tokenService.deduct(userId, tokenCost, 'pending');
    }

    const identifier = await this.resolveIdentifier(params.identifier);

    try {
      const videoJob = await videoJobRepository.create({
        userId: userId as any,
        identifier,
        status: 'queued',
        jobType: params.jobType,
        prompt: params.prompt,
        model: params.model,
        style: params.style ?? null,
        width: params.width,
        height: params.height,
        duration: params.duration,
        fps: params.fps ?? 24,
        sourceImageUrl: params.sourceImageUrl ?? null,
        textOverlay: params.textOverlay ?? null,
        tokenCost,
        progress: 0,
        bullJobId: '',
      } as Partial<IVideoJobDocument>);

      const jobId = videoJob._id.toString();

      const bullJob = await videoQueue.add('generate', {
        ...params,
        userId,
        tokenCost,
        isAdminJob: isAdmin,
        jobId,
      });

      await videoJobRepository.updateById(jobId, { bullJobId: bullJob.id });

      logger.info('Video job enqueued', { jobId, identifier, model: params.model, userId });

      return { jobId, identifier, estimatedCost: tokenCost };
    } catch (error) {
      if (!isAdmin) await tokenService.refund(userId, tokenCost);
      throw error;
    }
  }

  async getJobStatus(jobId: string, userId: string): Promise<VideoJobStatus> {
    const job = await videoJobRepository.findById(jobId);
    if (!job) throw new AppError('Video job not found', 404, 'JOB_NOT_FOUND');
    if (job.userId.toString() !== userId) throw new AppError('Forbidden', 403, 'FORBIDDEN');

    let videoUrl: string | undefined;
    if (job.videoUrl) {
      videoUrl = await storageService.getSignedUrlForStoredUrl(job.videoUrl);
    }

    return {
      status: job.status,
      progress: job.progress,
      videoUrl,
      identifier: job.identifier,
      errorMessage: job.errorMessage ?? undefined,
    };
  }

  async getUserJobs(
    userId: string,
    filter: VideoJobFilter,
    options: PaginationOptions,
  ): Promise<PaginatedResult<IVideoJobDocument>> {
    const result = await videoJobRepository.findByUserIdWithFilter(userId, filter, options);
    await this.signVideoUrls(result.data);
    return result;
  }

  async searchJobs(
    query: string,
    userId: string,
    options: PaginationOptions,
  ): Promise<PaginatedResult<IVideoJobDocument>> {
    const result = await videoJobRepository.searchByIdentifier(query, userId, options);
    await this.signVideoUrls(result.data);
    return result;
  }

  async cancelJob(jobId: string, userId: string): Promise<void> {
    const job = await videoJobRepository.findById(jobId);
    if (!job) throw new AppError('Video job not found', 404, 'JOB_NOT_FOUND');
    if (job.userId.toString() !== userId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    if (job.status !== 'queued') {
      throw new AppError(
        `Cannot cancel a job with status "${job.status}". Only queued jobs can be cancelled.`,
        400,
        'INVALID_JOB_STATUS',
      );
    }

    await videoJobRepository.updateJobResult(jobId, { status: 'cancelled' });
    // await tokenService.refund(userId, job.tokenCost);

    logger.info('Video job cancelled', { jobId, userId });
  }

  async getDownloadStream(jobId: string, userId: string) {
    const job = await videoJobRepository.findById(jobId);
    if (!job) throw new AppError('Video job not found', 404, 'JOB_NOT_FOUND');
    if (job.userId.toString() !== userId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    if (!job.videoUrl) throw new AppError('Video not ready', 404, 'VIDEO_NOT_READY');

    const stream = await storageService.getObjectStream(job.videoUrl);
    const filename = `video-${job.identifier}.mp4`;
    return { stream, filename };
  }

  private async signVideoUrls(jobs: IVideoJobDocument[]): Promise<void> {
    await Promise.all(
      jobs.map(async (job) => {
        if (job.videoUrl && !job.videoUrl.startsWith('svd://')) {
          job.videoUrl = await storageService.getSignedUrlForStoredUrl(job.videoUrl);
        }
      }),
    );
  }
}

export const videoService = new VideoService();
