import AudioJob, { IAudioJobDocument } from '../models/AudioJob.model';
import { BaseRepository, PaginationOptions, PaginatedResult } from './base.repository';
import { AudioStatus } from '../types/audio.types';

// @ts-expect-error IAudioJobDocument.model conflicts with Document.model - known Mongoose limitation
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

  async findByIdentifier(identifier: string): Promise<IAudioJobDocument | null> {
    return this.model.findOne({ identifier }).exec();
  }

  async findByIds(ids: string[]): Promise<IAudioJobDocument[]> {
    if (ids.length === 0) return [];
    return this.model.find({ _id: { $in: ids } } as any).exec();
  }

  async deleteByIds(ids: string[]): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await this.model.deleteMany({ _id: { $in: ids } } as any).exec();
    return result.deletedCount ?? 0;
  }

  async searchByIdentifier(
    query: string,
    userId: string,
    options?: PaginationOptions,
  ): Promise<PaginatedResult<IAudioJobDocument>> {
    const filter = {
      userId,
      identifier: { $regex: query, $options: 'i' },
    };
    return this.findAll(filter as any, options);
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
