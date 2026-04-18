import StoryVideo, { IStoryVideoDocument, StoryVideoStatus } from '../models/StoryVideo.model';
import { BaseRepository } from './base.repository';

export class StoryVideoRepository extends BaseRepository<IStoryVideoDocument> {
  constructor() {
    super(StoryVideo);
  }

  async findByIdentifier(identifier: string): Promise<IStoryVideoDocument | null> {
    return this.model.findOne({ identifier }).exec();
  }

  async findByStoryId(storyId: string): Promise<IStoryVideoDocument[]> {
    return this.model.find({ storyId }).sort({ createdAt: -1 }).exec();
  }

  async deleteByStoryId(storyId: string): Promise<number> {
    const result = await this.model.deleteMany({ storyId } as any).exec();
    return result.deletedCount ?? 0;
  }

  async updateStatus(
    jobId: string,
    update: Partial<{
      status: StoryVideoStatus;
      progress: number;
      videoUrl: string;
      errorMessage: string;
      bullJobId: string;
      completedAt: Date;
    }>,
  ): Promise<void> {
    await this.model.findByIdAndUpdate(jobId, { $set: update }).exec();
  }
}

export const storyVideoRepository = new StoryVideoRepository();
