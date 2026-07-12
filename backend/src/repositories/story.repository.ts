import Story, { IStoryDocument, IScene, IImageConfig } from '../models/Story.model';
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

  async updateImageConfig(
    storyId: string,
    config: IImageConfig,
  ): Promise<IStoryDocument | null> {
    return this.model
      .findByIdAndUpdate(storyId, { $set: { imageConfig: config } }, { new: true })
      .exec();
  }

  async pushSceneImage(
    storyId: string,
    sceneIndex: number,
    imageUrl: string,
  ): Promise<IStoryDocument | null> {
    return this.model
      .findByIdAndUpdate(
        storyId,
        {
          $push: { [`scenes.${sceneIndex}.images`]: imageUrl },
          $set:  { [`scenes.${sceneIndex}.imageUrl`]: imageUrl, [`scenes.${sceneIndex}.status`]: 'done' },
        },
        { new: true },
      )
      .exec();
  }

  async removeSceneImage(
    storyId: string,
    sceneIndex: number,
    imageUrl: string,
  ): Promise<IStoryDocument | null> {
    return this.model
      .findByIdAndUpdate(
        storyId,
        { $pull: { [`scenes.${sceneIndex}.images`]: imageUrl } },
        { new: true },
      )
      .exec();
  }

  async setStoryVideoJobId(storyId: string, storyVideoJobId: string): Promise<void> {
    await this.model
      .findByIdAndUpdate(storyId, { $set: { storyVideoJobId } })
      .exec();
  }
}

export const storyRepository = new StoryRepository();
