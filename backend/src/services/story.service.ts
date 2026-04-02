import { storyRepository } from '../repositories/story.repository';
import { promptService } from '../services/prompt.service';
import { imageService } from '../services/image.service';
import { storageService } from '../services/storage.service';
import { createLogger } from '../config/logger';
import { AppError } from '../middleware/errorHandler';
import { IStoryDocument } from '../models/Story.model';
import { ImageGenerationRequest } from '../types/image.types';
import { PaginationOptions, PaginatedResult } from '../repositories/base.repository';

const logger = createLogger('story-service');

class StoryService {
  async createStory(
    userId: string,
    storyText: string,
    title?: string,
  ): Promise<IStoryDocument> {
    // Generate scenes from the story text
    const storyScenes = await promptService.generateStoryScenes(storyText);

    // Map to IScene format with default status
    const scenes = storyScenes.map((scene) => ({
      sceneIndex: scene.sceneIndex,
      title: scene.title,
      description: scene.description,
      imagePrompt: scene.imagePrompt,
      imageJobId: null,
      imageUrl: null,
      status: 'pending' as const,
    }));

    const story = await storyRepository.create({
      userId: userId as any,
      title: title || `Story - ${new Date().toLocaleDateString()}`,
      rawText: storyText,
      scenes,
    } as Partial<IStoryDocument>);

    logger.info('Story created', {
      storyId: story._id.toString(),
      userId,
      sceneCount: scenes.length,
    });

    return story;
  }

  async getStory(storyId: string, userId: string): Promise<IStoryDocument> {
    const story = await storyRepository.findById(storyId);

    if (!story) {
      throw new AppError('Story not found', 404, 'STORY_NOT_FOUND');
    }

    if (story.userId.toString() !== userId) {
      throw new AppError('Unauthorized access to story', 403, 'FORBIDDEN');
    }

    await this.signSceneUrls(story);
    return story;
  }

  async getUserStories(
    userId: string,
    options: PaginationOptions,
  ): Promise<PaginatedResult<IStoryDocument>> {
    const result = await storyRepository.findByUserId(userId, options);
    await Promise.all(result.data.map((story) => this.signSceneUrls(story)));
    return result;
  }

  private async signSceneUrls(story: IStoryDocument): Promise<void> {
    await Promise.all(
      story.scenes.map(async (scene) => {
        if (scene.imageUrl) {
          scene.imageUrl = await storageService.getSignedUrlForStoredUrl(scene.imageUrl);
        }
      }),
    );
  }

  async updateScenePrompt(
    storyId: string,
    sceneIndex: number,
    imagePrompt: string,
    userId: string,
  ): Promise<IStoryDocument> {
    const story = await this.getStory(storyId, userId);

    if (sceneIndex < 0 || sceneIndex >= story.scenes.length) {
      throw new AppError(
        `Scene index ${sceneIndex} is out of range. Story has ${story.scenes.length} scenes.`,
        400,
        'INVALID_SCENE_INDEX',
      );
    }

    const updated = await storyRepository.updateScene(storyId, sceneIndex, {
      imagePrompt,
    });

    if (!updated) {
      throw new AppError('Failed to update scene', 500, 'UPDATE_FAILED');
    }

    logger.info('Scene prompt updated', {
      storyId,
      sceneIndex,
      userId,
    });

    return updated;
  }

  async generateSceneImage(
    storyId: string,
    sceneIndex: number,
    userId: string,
    userRole: string,
    params: Partial<ImageGenerationRequest>,
  ): Promise<string> {
    const story = await this.getStory(storyId, userId);

    const scene = story.scenes.find((s) => s.sceneIndex === sceneIndex);
    if (!scene) {
      throw new AppError(
        `Scene index ${sceneIndex} not found. Story has ${story.scenes.length} scenes.`,
        400,
        'INVALID_SCENE_INDEX',
      );
    }

    // Build the generation request using the scene's image prompt
    const generationParams: ImageGenerationRequest = {
      prompt: scene.imagePrompt,
      model: params.model || 'openai/dall-e-3',
      style: params.style || 'digital-art',
      width: params.width || 1024,
      height: params.height || 1024,
      format: params.format || 'png',
      steps: params.steps || 30,
      cfgScale: params.cfgScale || 7,
      seed: params.seed,
      count: 1,
      outputFormat: params.outputFormat || 'png',
    };

    // Enqueue the image generation job
    const { jobIds } = await imageService.enqueueJob(userId, generationParams, userRole, storyId, sceneIndex);
    const jobId = jobIds[0];

    // Update scene status to 'generating'
    await storyRepository.updateScene(storyId, sceneIndex, {
      status: 'generating',
      imageJobId: jobId as any,
    });

    logger.info('Scene image generation enqueued', {
      storyId,
      sceneIndex,
      jobId,
      userId,
    });

    return jobId;
  }
}

export const storyService = new StoryService();
