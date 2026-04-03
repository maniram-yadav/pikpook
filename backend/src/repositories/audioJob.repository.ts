import AudioJob, { IAudioJobDocument } from '../models/AudioJob.model';
import { BaseRepository, PaginationOptions, PaginatedResult } from './base.repository';
import { AudioStatus } from '../types/audio.types';

export class AudioJobRepository extends BaseRepository<IAudioJobDocument> {
  constructor() {
    super(AudioJob);
  }

  async findByUserId(
    userId: string,
    options?: PaginationOptions,
  ): Promise<PaginatedResult<IAudioJobDocument>> {
    return this.findAll({ userId } as any, options);
  }

  async findByUserIdWithStatus(
    userId: string,
    status?: AudioStatus,
    options?: PaginationOptions,
  ): Promise<PaginatedResult<IAudioJobDocument>> {
    const query: Record<string, unknown> = { userId };
    if (status) query.status = status;
    return this.findAll(query as any, options);
  }

  async updateJobResult(
    jobId: string,
    update: Partial<{
      status: AudioStatus;
      audioUrl: string;
      errorMessage: string;
      progress: number;
      bullJobId: string;
      completedAt: Date;
    }>,
  ): Promise<void> {
    await this.model.findByIdAndUpdate(jobId, { $set: update }).exec();
  }
}

export const audioJobRepository = new AudioJobRepository();
