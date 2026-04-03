import { storyRepository } from '../repositories/story.repository';
import { promptService } from '../services/prompt.service';
import { imageService } from '../services/image.service';
import { audioService } from '../services/audio.service';
import { storageService } from '../services/storage.service';
import { audioJobRepository } from '../repositories/audioJob.repository';
import { imageJobRepository } from '../repositories/imageJob.repository';
import { sceneMergeRepository } from '../repositories/sceneMerge.repository';
import { addMergeJob } from '../queue/mergeQueue';
import { createLogger } from '../config/logger';
import { AppError } from '../middleware/errorHandler';
import { IStoryDocument, IImageConfig } from '../models/Story.model';
import { ImageGenerationRequest } from '../types/image.types';
import { AudioGenerationRequest } from '../types/audio.types';
import type { VideoEffect } from './ffmpeg.service';
import { PaginationOptions, PaginatedResult } from '../repositories/base.repository';

const logger = createLogger('story-service');

class StoryService {
  async createStory(
    userId: string,
    storyText: string,
    title?: string,
  ): Promise<IStoryDocument> {
    // Generate scenes and extract characters in parallel
    const [storyScenes, characters] = await Promise.all([
      promptService.generateStoryScenes(storyText),
      promptService.extractCharacters(storyText),
    ]);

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
      characters,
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
        if (scene.audioJobId) {
          const audioJob = await audioJobRepository.findById(scene.audioJobId.toString());
          if (audioJob) {
            scene.audioStatus = audioJob.status;
            if (audioJob.audioUrl) {
              scene.audioUrl = await storageService.getSignedUrlForStoredUrl(audioJob.audioUrl);
            }
          }
        }
        if (scene.mergeJobId) {
          const mergeJob = await sceneMergeRepository.findById(scene.mergeJobId.toString());
          if (mergeJob) {
            scene.mergeStatus = mergeJob.status;
            if (mergeJob.videoUrl) {
              scene.mergeVideoUrl = await storageService.getSignedUrlForStoredUrl(mergeJob.videoUrl);
            }
          }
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

  async updateImageConfig(
    storyId: string,
    userId: string,
    config: IImageConfig,
  ): Promise<IStoryDocument> {
    await this.getStory(storyId, userId); // ownership check

    const updated = await storyRepository.updateImageConfig(storyId, config);
    if (!updated) {
      throw new AppError('Failed to update image config', 500, 'UPDATE_FAILED');
    }

    logger.info('Story image config updated', { storyId, userId, config });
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

    // Prepend locked character descriptions so every scene uses identical appearance
    const characterBlock =
      story.characters && story.characters.length > 0
        ? story.characters
            .map((c) => `${c.name}: ${c.visualDescription}`)
            .join('\n')
        : null;

    const prompt = characterBlock
      ? `[CHARACTER CONSISTENCY - maintain exact appearance]\n${characterBlock}\n\nSCENE: ${scene.imagePrompt}`
      : scene.imagePrompt;

    // Use story-level image config, falling back to safe defaults
    const cfg = story.imageConfig ?? {};
    const generationParams: ImageGenerationRequest = {
      prompt,
      model: cfg.model || 'openai/dall-e-3',
      style: cfg.style || 'cinematic',
      width: cfg.width || 1024,
      height: cfg.height || 1024,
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

  async generateSceneAudio(
    storyId: string,
    sceneIndex: number,
    userId: string,
    userRole: string,
    audioParams: AudioGenerationRequest,
  ): Promise<{ jobId: string; identifier: string }> {
    const story = await this.getStory(storyId, userId);

    const scene = story.scenes.find((s) => s.sceneIndex === sceneIndex);
    if (!scene) {
      throw new AppError(
        `Scene index ${sceneIndex} not found`,
        400,
        'INVALID_SCENE_INDEX',
      );
    }

    const result = await audioService.enqueueJob(userId, audioParams, userRole);

    await storyRepository.updateScene(storyId, sceneIndex, {
      audioJobId: result.jobId as any,
      audioStatus: 'queued',
      audioUrl: null,
    });

    logger.info('Scene audio generation enqueued', {
      storyId,
      sceneIndex,
      jobId: result.jobId,
      identifier: result.identifier,
      userId,
    });

    return { jobId: result.jobId, identifier: result.identifier };
  }

  async generateSceneMerge(
    storyId: string,
    sceneIndex: number,
    userId: string,
    effect: VideoEffect,
  ): Promise<{ mergeJobId: string }> {
    const story = await this.getStory(storyId, userId);

    const scene = story.scenes.find((s) => s.sceneIndex === sceneIndex);
    if (!scene) {
      throw new AppError(`Scene index ${sceneIndex} not found`, 400, 'INVALID_SCENE_INDEX');
    }

    // We need raw S3 URLs (not signed) to store in DB — fetch from source records
    const imageJob = scene.imageJobId
      ? await imageJobRepository.findById(scene.imageJobId.toString())
      : null;
    const audioJob = scene.audioJobId
      ? await audioJobRepository.findById(scene.audioJobId.toString())
      : null;

    if (!imageJob?.imageUrl) {
      throw new AppError('Scene image is not ready', 400, 'IMAGE_NOT_READY');
    }
    if (!audioJob?.audioUrl) {
      throw new AppError('Scene audio is not ready', 400, 'AUDIO_NOT_READY');
    }

    // Create the merge job record
    const mergeJob = await sceneMergeRepository.create({
      userId:     userId as any,
      storyId:    storyId as any,
      sceneIndex,
      imageUrl:   imageJob.imageUrl,
      audioUrl:   audioJob.audioUrl,
      effect,
      status:     'queued',
      progress:   0,
    } as any);

    const mergeJobId = mergeJob._id.toString();

    // Enqueue BullMQ job
    const bullJob = await addMergeJob({
      mergeJobId,
      userId,
      storyId,
      sceneIndex,
      imageUrl: imageJob.imageUrl,
      audioUrl: audioJob.audioUrl,
      effect,
    });

    await sceneMergeRepository.updateStatus(mergeJobId, { bullJobId: bullJob.id });

    // Write mergeJobId back to scene subdoc
    await storyRepository.updateScene(storyId, sceneIndex, {
      mergeJobId,
      mergeStatus:   'queued',
      mergeVideoUrl: null,
    } as any);

    logger.info('Scene merge enqueued', { mergeJobId, storyId, sceneIndex, effect, userId });

    return { mergeJobId };
  }

  async getMergeJobStatus(mergeJobId: string, userId: string) {
    const job = await sceneMergeRepository.findById(mergeJobId);
    if (!job) throw new AppError('Merge job not found', 404, 'JOB_NOT_FOUND');
    if (job.userId.toString() !== userId) throw new AppError('Forbidden', 403, 'FORBIDDEN');

    let videoUrl: string | undefined;
    if (job.videoUrl) {
      videoUrl = await storageService.getSignedUrlForStoredUrl(job.videoUrl);
    }

    return {
      mergeJobId: job._id.toString(),
      status:      job.status,
      progress:    job.progress,
      videoUrl,
      errorMessage: job.errorMessage,
    };
  }

  async getMergeVideoStream(mergeJobId: string, userId: string) {
    const job = await sceneMergeRepository.findById(mergeJobId);
    if (!job) throw new AppError('Merge job not found', 404, 'JOB_NOT_FOUND');
    if (job.userId.toString() !== userId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    if (!job.videoUrl) throw new AppError('Video not ready', 404, 'VIDEO_NOT_READY');

    const stream = await storageService.getObjectStream(job.videoUrl);
    const filename = `scene-${job.sceneIndex + 1}-merged.mp4`;
    return { stream, filename };
  }
}

export const storyService = new StoryService();
