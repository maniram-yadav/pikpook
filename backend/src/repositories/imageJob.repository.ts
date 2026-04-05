import ImageJob, { IImageJobDocument } from '../models/ImageJob.model';
import { BaseRepository, PaginationOptions, PaginatedResult } from './base.repository';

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
}

export const imageJobRepository = new ImageJobRepository();
