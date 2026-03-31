import Story, { IStoryDocument, IScene } from '../models/Story.model';
import { BaseRepository, PaginationOptions, PaginatedResult } from './base.repository';

export class StoryRepository extends BaseRepository<IStoryDocument> {
  constructor() {
    super(Story);
  }

  async findByUserId(
    userId: string,
    options?: PaginationOptions,
  ): Promise<PaginatedResult<IStoryDocument>> {
    return this.findAll({ userId } as any, options);
  }

  async updateScene(
    storyId: string,
    sceneIndex: number,
    update: Partial<IScene>,
  ): Promise<IStoryDocument | null> {
    const setFields: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(update)) {
      setFields[`scenes.${sceneIndex}.${key}`] = value;
    }

    return this.model
      .findByIdAndUpdate(storyId, { $set: setFields }, { new: true })
      .exec();
  }
}

export const storyRepository = new StoryRepository();
