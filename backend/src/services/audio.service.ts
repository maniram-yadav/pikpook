import { randomBytes } from 'crypto';
import { audioJobRepository } from '../repositories/audioJob.repository';
import { tokenService } from './token.service';
import { storageService } from './storage.service';
import { audioQueue } from '../queue/audioQueue';
import { createLogger } from '../config/logger';
import { AppError } from '../middleware/errorHandler';
import { IAudioJobDocument } from '../models/AudioJob.model';
import {
  AudioGenerationRequest,
  AudioEnqueueResult,
  AudioJobStatus,
  AudioStatus,
} from '../types/audio.types';
import { PaginationOptions, PaginatedResult } from '../repositories/base.repository';

const logger = createLogger('audio-service');

// 1 token per 50 characters (minimum 1)
const TOKENS_PER_CHAR = 1 / 50;

function generateShortId(): string {
  return randomBytes(4).toString('hex'); // 8 hex chars
}

class AudioService {
  private calcCost(text: string): number {
    return Math.max(1, Math.ceil(text.length * TOKENS_PER_CHAR));
  }

  private async resolveIdentifier(requestedId?: string): Promise<string> {
    if (!requestedId || requestedId.trim() === '') {
      // Auto-generate until unique
      let candidate = `aud-${generateShortId()}`;
      while (await audioJobRepository.findByIdentifier(candidate)) {
        candidate = `aud-${generateShortId()}`;
      }
      return candidate;
    }

    const base = requestedId.trim();
    const existing = await audioJobRepository.findByIdentifier(base);
    if (!existing) return base;

    // Identifier taken — find next available counter suffix
    let counter = 2;
    while (await audioJobRepository.findByIdentifier(`${base}-${counter}`)) {
      counter++;
    }
    return `${base}-${counter}`;
  }

  async enqueueJob(
    userId: string,
    params: AudioGenerationRequest,
    userRole: string = 'user',
  ): Promise<AudioEnqueueResult> {
    const isAdmin = userRole === 'admin';
    const tokenCost = isAdmin ? 0 : this.calcCost(params.text);

    if (!isAdmin) {
      await tokenService.validateSufficientBalance(userId, tokenCost);
      await tokenService.deduct(userId, tokenCost, 'pending');
    }

    const identifier = await this.resolveIdentifier(params.identifier);

    try {
      const audioJob = await audioJobRepository.create({
        userId:     userId as any,
        identifier,
        text:       params.text,
        provider:   params.provider,
        voiceId:    params.voiceId,
        emotion:    params.emotion,
        speed:      params.speed ?? 1.0,
        model:      params.model,
        status:     'queued',
        tokenCost,
        progress:   0,
      } as Partial<IAudioJobDocument>);

      const jobId = audioJob._id.toString();

      const bullJob = await audioQueue.add('generate', {
        ...params,
        userId,
        jobId,
        tokenCost,
        isAdminJob: isAdmin,
      });

      await audioJobRepository.updateJobResult(jobId, { bullJobId: bullJob.id });

      logger.info('Audio job enqueued', { jobId, identifier, provider: params.provider, userId });

      return { jobId, identifier, estimatedCost: tokenCost };
    } catch (error) {
      if (!isAdmin) await tokenService.refund(userId, tokenCost);
      throw error;
    }
  }

  async getJobStatus(jobId: string, userId: string): Promise<AudioJobStatus> {
    const job = await audioJobRepository.findById(jobId);
    if (!job) throw new AppError('Audio job not found', 404, 'JOB_NOT_FOUND');
    if (job.userId.toString() !== userId) throw new AppError('Forbidden', 403, 'FORBIDDEN');

    let audioUrl: string | undefined;
    if (job.audioUrl) {
      audioUrl = await storageService.getSignedUrlForStoredUrl(job.audioUrl);
    }

    return this.toStatus(job, audioUrl);
  }

  async getUserJobs(
    userId: string,
    status?: AudioStatus,
    options?: PaginationOptions,
  ): Promise<PaginatedResult<AudioJobStatus>> {
    const result = await audioJobRepository.findByUserIdWithStatus(userId, status, options);
    const data = await Promise.all(result.data.map(async (job) => {
      let audioUrl: string | undefined;
      if (job.audioUrl) {
        audioUrl = await storageService.getSignedUrlForStoredUrl(job.audioUrl);
      }
      return this.toStatus(job, audioUrl);
    }));
    return { ...result, data };
  }

  async searchJobs(
    query: string,
    userId: string,
    options?: PaginationOptions,
  ): Promise<PaginatedResult<AudioJobStatus>> {
    const result = await audioJobRepository.searchByIdentifier(query, userId, options);
    const data = await Promise.all(result.data.map(async (job) => {
      let audioUrl: string | undefined;
      if (job.audioUrl) {
        audioUrl = await storageService.getSignedUrlForStoredUrl(job.audioUrl);
      }
      return this.toStatus(job, audioUrl);
    }));
    return { ...result, data };
  }

  async getDownloadStream(jobId: string, userId: string) {
    const job = await audioJobRepository.findById(jobId);
    if (!job) throw new AppError('Audio job not found', 404, 'JOB_NOT_FOUND');
    if (job.userId.toString() !== userId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    if (!job.audioUrl) throw new AppError('Audio not ready', 404, 'AUDIO_NOT_READY');

    const stream = await storageService.getObjectStream(job.audioUrl);
    const ext = job.audioUrl.split('.').pop() ?? 'mp3';
    const filename = `audio-${job.identifier}.${ext}`;
    return { stream, filename };
  }

  private toStatus(job: IAudioJobDocument, audioUrl?: string): AudioJobStatus {
    return {
      _id:          job._id.toString(),
      identifier:   job.identifier,
      status:       job.status,
      audioUrl,
      errorMessage: job.errorMessage,
      progress:     job.progress,
      text:         job.text,
      provider:     job.provider,
      voiceId:      job.voiceId,
      emotion:      job.emotion,
      speed:        job.speed,
      model:        job.model,
      tokenCost:    job.tokenCost,
      createdAt:    job.createdAt.toISOString(),
      completedAt:  job.completedAt?.toISOString(),
    };
  }
}

export const audioService = new AudioService();
