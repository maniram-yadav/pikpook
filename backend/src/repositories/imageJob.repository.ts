import ImageJob, { IImageJobDocument } from '../models/ImageJob.model';
import { BaseRepository, PaginationOptions, PaginatedResult } from './base.repository';

export interface ImageJobFilter {
  status?: string;
  model?: string;
}

// @ts-expect-error IImageJobDocument.model conflicts with Document.model - known Mongoose limitation
export class ImageJobRepository extends BaseRepository<IImageJobDocument> {
  constructor() {
    super(ImageJob);
  }

  async findByUserId(
    userId: string,
    options?: PaginationOptions,
  ): Promise<PaginatedResult<IImageJobDocument>> {
    return this.findAll({ userId } as any, options);
  }

  async findByUserIdWithFilter(
    userId: string,
    filter: ImageJobFilter,
    options?: PaginationOptions,
  ): Promise<PaginatedResult<IImageJobDocument>> {
    const query: Record<string, unknown> = { userId };
    if (filter.status) query.status = filter.status;
    if (filter.model) query.model = filter.model;
    return this.findAll(query as any, options);
  }

  async updateJobResult(
    jobId: string,
    update: {
      imageUrl?: string;
      status?: string;
      errorMessage?: string;
      completedAt?: Date;
      progress?: number;
    },
  ): Promise<void> {
    await this.model.findByIdAndUpdate(jobId, { $set: update }).exec();
  }

  async findByIdentifier(identifier: string): Promise<IImageJobDocument | null> {
    return this.model.findOne({ identifier }).exec();
  }

  async findByBullJobId(bullJobId: string): Promise<IImageJobDocument | null> {
    return this.model.findOne({ bullJobId }).exec();
  }

  async findByStoryId(storyId: string): Promise<IImageJobDocument[]> {
    return this.model.find({ storyId } as any).exec();
  }

  async deleteByStoryId(storyId: string): Promise<number> {
    const result = await this.model.deleteMany({ storyId } as any).exec();
    return result.deletedCount ?? 0;
  }
}

export const imageJobRepository = new ImageJobRepository();
