import VideoJob, { IVideoJobDocument } from '../models/VideoJob.model';
import { BaseRepository, PaginationOptions, PaginatedResult } from './base.repository';
import { VideoStatus, VideoJobType } from '../types/video.types';

export interface VideoJobFilter {
  status?: VideoStatus;
  jobType?: VideoJobType;
  model?: string;
}

export class VideoJobRepository extends BaseRepository<IVideoJobDocument> {
  constructor() {
    super(VideoJob);
  }

  async findByUserId(
    userId: string,
    options?: PaginationOptions,
  ): Promise<PaginatedResult<IVideoJobDocument>> {
    return this.findAll({ userId } as any, options);
  }

  async findByUserIdWithFilter(
    userId: string,
    filter: VideoJobFilter,
    options?: PaginationOptions,
  ): Promise<PaginatedResult<IVideoJobDocument>> {
    const query: Record<string, unknown> = { userId };
    if (filter.status) query.status = filter.status;
    if (filter.jobType) query.jobType = filter.jobType;
    if (filter.model) query.model = filter.model;
    return this.findAll(query as any, options);
  }

  async findByIdentifier(identifier: string): Promise<IVideoJobDocument | null> {
    return this.model.findOne({ identifier }).exec();
  }

  async searchByIdentifier(
    query: string,
    userId: string,
    options?: PaginationOptions,
  ): Promise<PaginatedResult<IVideoJobDocument>> {
    const filter = {
      userId,
      identifier: { $regex: query, $options: 'i' },
    };
    return this.findAll(filter as any, options);
  }

  async countByIdentifierPrefix(base: string): Promise<number> {
    return this.model.countDocuments({
      identifier: { $regex: `^${base}`, $options: 'i' },
    }).exec();
  }

  async updateJobResult(
    jobId: string,
    update: {
      videoUrl?: string;
      status?: string;
      errorMessage?: string;
      completedAt?: Date;
      progress?: number;
    },
  ): Promise<void> {
    await this.model.findByIdAndUpdate(jobId, { $set: update }).exec();
  }
}

export const videoJobRepository = new VideoJobRepository();
