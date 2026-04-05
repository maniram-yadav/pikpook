import SceneMerge, { ISceneMergeDocument, MergeStatus } from '../models/SceneMerge.model';
import { BaseRepository } from './base.repository';

export class SceneMergeRepository extends BaseRepository<ISceneMergeDocument> {
  constructor() {
    super(SceneMerge);
  }

  async findByIdentifier(identifier: string): Promise<ISceneMergeDocument | null> {
    return this.model.findOne({ identifier }).exec();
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
