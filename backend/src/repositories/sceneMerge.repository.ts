import SceneMerge, { ISceneMergeDocument, MergeStatus } from '../models/SceneMerge.model';
import { BaseRepository } from './base.repository';

export class SceneMergeRepository extends BaseRepository<ISceneMergeDocument> {
  constructor() {
    super(SceneMerge);
  }

  async findByIdentifier(identifier: string): Promise<ISceneMergeDocument | null> {
    return this.model.findOne({ identifier }).exec();
  }

  async findByStoryId(storyId: string): Promise<ISceneMergeDocument[]> {
    return this.model.find({ storyId } as any).exec();
  }

  async deleteByStoryId(storyId: string): Promise<number> {
    const result = await this.model.deleteMany({ storyId } as any).exec();
    return result.deletedCount ?? 0;
  }

  async updateStatus(
    jobId: string,
    update: Partial<{
      status: MergeStatus;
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

export const sceneMergeRepository = new SceneMergeRepository();
