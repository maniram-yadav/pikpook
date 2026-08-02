import { storyRepository } from '../repositories/story.repository';
import { promptService } from '../services/prompt.service';
import { imageService } from '../services/image.service';
import { audioService } from '../services/audio.service';
import { storageService } from '../services/storage.service';
import { audioJobRepository } from '../repositories/audioJob.repository';
import { imageJobRepository } from '../repositories/imageJob.repository';
import { sceneMergeRepository } from '../repositories/sceneMerge.repository';
import { storyVideoRepository } from '../repositories/storyVideo.repository';
import { addMergeJob, removeMergeJob } from '../queue/mergeQueue';
import { addStoryVideoJob, removeStoryVideoJob } from '../queue/storyVideoQueue';
import { removeImageJob } from '../queue/imageQueue';
import { removeAudioJob } from '../queue/audioQueue';
import { tokenService } from '../services/token.service';
import { createLogger } from '../config/logger';
import { AppError } from '../middleware/errorHandler';
import { IStoryDocument, IImageConfig } from '../models/Story.model';
import { ImageGenerationRequest } from '../types/image.types';
import { AudioGenerationRequest } from '../types/audio.types';
import type { VideoEffect, TransitionEffect } from './ffmpeg.service';
import { PaginationOptions, PaginatedResult } from '../repositories/base.repository';

const logger = createLogger('story-service');

/** Convert a story title to a safe slug for use in identifiers */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 35);
}

/** Resolve a unique identifier against a repository's findByIdentifier method */
async function resolveUniqueId(
  base: string,
  exists: (id: string) => Promise<unknown>,
): Promise<string> {
  if (!await exists(base)) return base;
  let counter = 2;
  while (await exists(`${base}-${counter}`)) counter++;
  return `${base}-${counter}`;
}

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
        if (scene.images && scene.images.length > 0) {
          scene.images = await Promise.all(
            scene.images.map((url) => storageService.getSignedUrlForStoredUrl(url)),
          );
          // Set imageUrl to the most recent signed image for backward compat
          scene.imageUrl = scene.images[scene.images.length - 1];
        } else if (scene.imageUrl) {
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

  /** Append storyVideoStatus/storyVideoUrl onto the story plain object for the API response */
  async getStoryVideoInitialState(story: IStoryDocument): Promise<{
    storyVideoJobId: string | null;
    storyVideoStatus: string | null;
    storyVideoUrl: string | null;
    storyVideoProgress: number;
  }> {
    if (!story.storyVideoJobId) {
      return { storyVideoJobId: null, storyVideoStatus: null, storyVideoUrl: null, storyVideoProgress: 0 };
    }
    const job = await storyVideoRepository.findById(story.storyVideoJobId);
    if (!job) {
      return { storyVideoJobId: story.storyVideoJobId, storyVideoStatus: null, storyVideoUrl: null, storyVideoProgress: 0 };
    }
    let storyVideoUrl: string | null = null;
    if (job.videoUrl) {
      storyVideoUrl = await storageService.getSignedUrlForStoredUrl(job.videoUrl);
    }
    return {
      storyVideoJobId: job._id.toString(),
      storyVideoStatus: job.status,
      storyVideoUrl,
      storyVideoProgress: job.progress,
    };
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

  async updateTitle(
    storyId: string,
    userId: string,
    title: string,
  ): Promise<IStoryDocument> {
    await this.getStory(storyId, userId); // ownership check

    const trimmed = title.trim();
    if (!trimmed) {
      throw new AppError('Title cannot be empty', 400, 'INVALID_TITLE');
    }

    const updated = await storyRepository.updateById(storyId, { title: trimmed } as any);
    if (!updated) {
      throw new AppError('Failed to update title', 500, 'UPDATE_FAILED');
    }

    logger.info('Story title updated', { storyId, userId });
    return updated;
  }

  async deleteStory(storyId: string, userId: string): Promise<void> {
    const story = await this.getStory(storyId, userId);

    // Collect audio job IDs from scenes
    const audioJobIds = story.scenes
      .map((s) => s.audioJobId?.toString())
      .filter((id): id is string => !!id);

    // Load related jobs (we need their URLs and bullJobIds)
    const [imageJobs, audioJobs, mergeJobs, storyVideos] = await Promise.all([
      imageJobRepository.findByStoryId(storyId),
      audioJobRepository.findByIds(audioJobIds),
      sceneMergeRepository.findByStoryId(storyId),
      storyVideoRepository.findByStoryId(storyId),
    ]);

    // Cancel any active bull jobs — ignore failures (may already be running/completed)
    await Promise.all([
      ...imageJobs
        .filter((j) => j.bullJobId && (j.status === 'queued' || j.status === 'processing'))
        .map((j) => removeImageJob(j.bullJobId!).catch(() => undefined)),
      ...audioJobs
        .filter((j) => j.bullJobId && (j.status === 'queued' || j.status === 'processing'))
        .map((j) => removeAudioJob(j.bullJobId!).catch(() => undefined)),
      ...mergeJobs
        .filter((j) => j.bullJobId && (j.status === 'queued' || j.status === 'processing'))
        .map((j) => removeMergeJob(j.bullJobId!).catch(() => undefined)),
      ...storyVideos
        .filter((j) => j.bullJobId && (j.status === 'queued' || j.status === 'processing'))
        .map((j) => removeStoryVideoJob(j.bullJobId!).catch(() => undefined)),
    ]);

    // Collect all S3 URLs to delete
    const s3Urls: string[] = [];
    imageJobs.forEach((j) => { if (j.imageUrl) s3Urls.push(j.imageUrl); });
    audioJobs.forEach((j) => { if (j.audioUrl) s3Urls.push(j.audioUrl); });
    mergeJobs.forEach((j) => { if (j.videoUrl) s3Urls.push(j.videoUrl); });
    storyVideos.forEach((j) => { if (j.videoUrl) s3Urls.push(j.videoUrl); });

    // Delete S3 objects in parallel (deleteByUrl already catches its own errors)
    await Promise.all(s3Urls.map((url) => storageService.deleteByUrl(url)));

    // Delete DB records
    await Promise.all([
      imageJobRepository.deleteByStoryId(storyId),
      audioJobRepository.deleteByIds(audioJobIds),
      sceneMergeRepository.deleteByStoryId(storyId),
      storyVideoRepository.deleteByStoryId(storyId),
      storyRepository.deleteById(storyId),
    ]);

    logger.info('Story and all resources deleted', {
      storyId,
      userId,
      imageJobs: imageJobs.length,
      audioJobs: audioJobs.length,
      mergeJobs: mergeJobs.length,
      storyVideos: storyVideos.length,
      s3Objects: s3Urls.length,
    });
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
      model: cfg.model || 'openai/gpt-image-1',
      style: cfg.style || 'cinematic',
      width: cfg.width || 1024,
      height: cfg.height || 1024,
      jobType: 'text2image',
      format: params.format || 'png',
      steps: params.steps || 30,
      cfgScale: params.cfgScale || 7,
      seed: params.seed,
      count: 1,
      outputFormat: params.outputFormat || 'png',
    };

    // Assign story-scoped identifier: {story-slug}-scene-{n}-image
    const storySlug = slugify(story.title);
    const imageIdBase = `${storySlug}-scene-${sceneIndex + 1}-image`;
    generationParams.identifier = await resolveUniqueId(
      imageIdBase,
      (id) => imageJobRepository.findByIdentifier(id),
    );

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

  async generateStoryImages(
    storyId: string,
    userId: string,
    userRole: string,
  ): Promise<{ sceneIndex: number; jobId: string }[]> {
    const story = await this.getStory(storyId, userId);

    const results: { sceneIndex: number; jobId: string }[] = [];

    // Sequential to keep per-user token balance checks/deductions race-free.
    // Regenerates every scene unconditionally, even ones that already have an image.
    for (const scene of story.scenes) {
      const jobId = await this.generateSceneImage(storyId, scene.sceneIndex, userId, userRole, {});
      results.push({ sceneIndex: scene.sceneIndex, jobId });
    }

    logger.info('Story-level bulk image generation enqueued', {
      storyId,
      userId,
      sceneCount: results.length,
    });

    return results;
  }

  async deleteSceneImage(
    storyId: string,
    sceneIndex: number,
    imageIndex: number,
    userId: string,
  ): Promise<{ images: string[] }> {
    const story = await this.getStory(storyId, userId);

    // Re-fetch raw (unsigned) images, since getStory sign-mutated them
    const rawStory = await storyRepository.findById(storyId);
    if (!rawStory) throw new AppError('Story not found', 404, 'STORY_NOT_FOUND');

    const scene = rawStory.scenes.find((s) => s.sceneIndex === sceneIndex);
    if (!scene) {
      throw new AppError(`Scene ${sceneIndex} not found`, 400, 'INVALID_SCENE_INDEX');
    }

    const images = scene.images ?? [];
    if (imageIndex < 0 || imageIndex >= images.length) {
      throw new AppError('Image index out of range', 400, 'INVALID_IMAGE_INDEX');
    }

    const targetUrl = images[imageIndex];

    // Remove from S3 (best-effort)
    await storageService.deleteByUrl(targetUrl);

    // Remove from scene.images (first matching entry)
    await storyRepository.removeSceneImage(storyId, sceneIndex, targetUrl);

    // Recompute remaining, update imageUrl to last remaining (or null) + status
    const remaining = images.filter((_, i) => i !== imageIndex);
    const nextImageUrl = remaining[remaining.length - 1] ?? null;
    await storyRepository.updateScene(storyId, sceneIndex, {
      imageUrl: nextImageUrl,
      status: nextImageUrl ? 'done' : 'pending',
    } as any);

    logger.info('Scene image deleted', { storyId, sceneIndex, imageIndex, userId });

    // Return signed URLs for the remaining images
    const signed = await Promise.all(
      remaining.map((url) => storageService.getSignedUrlForStoredUrl(url)),
    );

    // Avoid unused-var lint on `story`
    void story;

    return { images: signed };
  }

  async cancelSceneImage(
    storyId: string,
    sceneIndex: number,
    userId: string,
  ): Promise<void> {
    const story = await this.getStory(storyId, userId);

    const scene = story.scenes.find((s) => s.sceneIndex === sceneIndex);
    if (!scene) {
      throw new AppError(`Scene index ${sceneIndex} not found`, 400, 'INVALID_SCENE_INDEX');
    }

    if (scene.status !== 'generating') {
      throw new AppError(
        `Scene image is not in generating state (current: ${scene.status})`,
        400,
        'NOT_CANCELLABLE',
      );
    }

    if (!scene.imageJobId) {
      throw new AppError('No active image job for this scene', 400, 'NO_JOB');
    }

    const imageJob = await imageJobRepository.findById(scene.imageJobId.toString());
    if (imageJob && imageJob.status !== 'done' && imageJob.status !== 'failed' && imageJob.status !== 'cancelled') {
      await imageJobRepository.updateById(imageJob._id.toString(), { status: 'cancelled' });

      if (imageJob.bullJobId) {
        await removeImageJob(imageJob.bullJobId).catch(() => { /* already active */ });
      }

      // Refund tokens (only if we had deducted them — non-admin)
      if (imageJob.tokenCost > 0) {
        // await tokenService.refund(userId, imageJob.tokenCost);
      }
    }

    // Reset scene back to pending so user can regenerate
    await storyRepository.updateScene(storyId, sceneIndex, {
      status: 'pending',
      imageJobId: null,
    } as any);

    logger.info('Scene image generation cancelled', { storyId, sceneIndex, userId });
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

    // Assign story-scoped identifier: {story-slug}-scene-{n}-audio
    const storySlug = slugify(story.title);
    audioParams.identifier = await resolveUniqueId(
      `${storySlug}-scene-${sceneIndex + 1}-audio`,
      (id) => audioJobRepository.findByIdentifier(id),
    );

    const result = await audioService.enqueueJob(userId, audioParams, userRole);

    await storyRepository.updateScene(storyId, sceneIndex, {
      audioJobId: result.jobId as any,
      audioStatus: 'queued',
      audioUrl: null,
      description: audioParams.text,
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

  async generateStoryAudio(
    storyId: string,
    userId: string,
    userRole: string,
    audioParams: Omit<AudioGenerationRequest, 'text' | 'identifier'>,
    overrideExisting: boolean = false,
  ): Promise<{ sceneIndex: number; jobId: string; identifier: string }[]> {
    const story = await this.getStory(storyId, userId);

    const targets = story.scenes.filter((s) => {
      // Never touch a job that's actively being generated
      if (s.audioStatus === 'queued' || s.audioStatus === 'processing') return false;
      return overrideExisting || s.audioStatus !== 'done';
    });

    if (targets.length === 0) {
      throw new AppError(
        overrideExisting
          ? 'No scenes are eligible for audio regeneration right now'
          : 'All scenes already have audio generated or in progress',
        400,
        'NO_PENDING_SCENES',
      );
    }

    const storySlug = slugify(story.title);
    const results: { sceneIndex: number; jobId: string; identifier: string }[] = [];

    // Sequential to keep per-user token balance checks/deductions race-free
    for (const scene of targets) {
      // Regenerating an already-done scene: drop its old audio file + job record first
      if (overrideExisting && scene.audioJobId) {
        const oldJob = await audioJobRepository.findById(scene.audioJobId.toString());
        if (oldJob) {
          if (oldJob.audioUrl) await storageService.deleteByUrl(oldJob.audioUrl);
          await audioJobRepository.deleteByIds([oldJob._id.toString()]);
        }
      }

      const identifier = await resolveUniqueId(
        `${storySlug}-scene-${scene.sceneIndex + 1}-audio`,
        (id) => audioJobRepository.findByIdentifier(id),
      );

      const result = await audioService.enqueueJob(
        userId,
        { ...audioParams, text: scene.description, identifier },
        userRole,
      );

      await storyRepository.updateScene(storyId, scene.sceneIndex, {
        audioJobId: result.jobId as any,
        audioStatus: 'queued',
        audioUrl: null,
      });

      results.push({ sceneIndex: scene.sceneIndex, jobId: result.jobId, identifier: result.identifier });
    }

    logger.info('Story-level bulk audio generation enqueued', {
      storyId,
      userId,
      sceneCount: results.length,
      overrideExisting,
    });

    return results;
  }

  async generateSceneMerge(
    storyId: string,
    sceneIndex: number,
    userId: string,
    effect: VideoEffect,
  ): Promise<{ mergeJobId: string }> {
    const story = await this.getStory(storyId, userId); // ownership check

    // Re-fetch raw (unsigned) story so we have raw image URLs
    const rawStory = await storyRepository.findById(storyId);
    if (!rawStory) throw new AppError('Story not found', 404, 'STORY_NOT_FOUND');

    const scene = rawStory.scenes.find((s) => s.sceneIndex === sceneIndex);
    if (!scene) {
      throw new AppError(`Scene index ${sceneIndex} not found`, 400, 'INVALID_SCENE_INDEX');
    }

    const audioJob = scene.audioJobId
      ? await audioJobRepository.findById(scene.audioJobId.toString())
      : null;

    // Prefer the full image history; fall back to the latest imageUrl / imageJob.imageUrl
    let imageUrls: string[] = Array.isArray(scene.images) ? [...scene.images] : [];
    if (imageUrls.length === 0) {
      const imageJob = scene.imageJobId
        ? await imageJobRepository.findById(scene.imageJobId.toString())
        : null;
      const latest = scene.imageUrl || imageJob?.imageUrl;
      if (latest) imageUrls = [latest];
    }

    if (imageUrls.length === 0) {
      throw new AppError('Scene image is not ready', 400, 'IMAGE_NOT_READY');
    }
    if (!audioJob?.audioUrl) {
      throw new AppError('Scene audio is not ready', 400, 'AUDIO_NOT_READY');
    }

    // Assign story-scoped identifier: {story-slug}-scene-{n}-video
    const mergeSlug = slugify(story.title);
    const mergeIdentifier = await resolveUniqueId(
      `${mergeSlug}-scene-${sceneIndex + 1}-video`,
      (id) => sceneMergeRepository.findByIdentifier(id),
    );

    const primaryImageUrl = imageUrls[imageUrls.length - 1];

    // Create the merge job record
    const mergeJob = await sceneMergeRepository.create({
      userId:     userId as any,
      storyId:    storyId as any,
      identifier: mergeIdentifier,
      sceneIndex,
      imageUrl:   primaryImageUrl,
      audioUrl:   audioJob.audioUrl,
      effect,
      status:     'queued',
      progress:   0,
    } as any);

    const mergeJobId = mergeJob._id.toString();

    // Enqueue BullMQ job with the full image list
    const bullJob = await addMergeJob({
      mergeJobId,
      userId,
      storyId,
      sceneIndex,
      imageUrl: primaryImageUrl,
      imageUrls,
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

  async generateStoryMerge(
    storyId: string,
    userId: string,
    effect: VideoEffect = 'none',
  ): Promise<{ sceneIndex: number; mergeJobId: string }[]> {
    const story = await this.getStory(storyId, userId);

    // Only scenes with both image + audio ready, and not already merging
    const targets = story.scenes.filter((s) => {
      if (s.mergeStatus === 'queued' || s.mergeStatus === 'processing') return false;
      const imageReady = s.status === 'done' && !!s.imageUrl;
      const audioReady = s.audioStatus === 'done';
      return imageReady && audioReady;
    });

    if (targets.length === 0) {
      throw new AppError(
        'No scenes are ready to merge (each scene needs both image and audio generated)',
        400,
        'NO_ELIGIBLE_SCENES',
      );
    }

    const results: { sceneIndex: number; mergeJobId: string }[] = [];

    // Sequential to mirror generateStoryImages/generateStoryAudio and keep identifier resolution race-free
    for (const scene of targets) {
      const { mergeJobId } = await this.generateSceneMerge(storyId, scene.sceneIndex, userId, effect);
      results.push({ sceneIndex: scene.sceneIndex, mergeJobId });
    }

    logger.info('Story-level bulk scene merge enqueued', {
      storyId,
      userId,
      sceneCount: results.length,
      effect,
    });

    return results;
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
    const filename = `${job.identifier ?? `scene-${job.sceneIndex + 1}-merged`}.mp4`;
    return { stream, filename };
  }

  async cancelSceneMerge(mergeJobId: string, userId: string): Promise<void> {
    const job = await sceneMergeRepository.findById(mergeJobId);
    if (!job) throw new AppError('Merge job not found', 404, 'JOB_NOT_FOUND');
    if (job.userId.toString() !== userId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    if (job.status !== 'queued' && job.status !== 'processing') {
      throw new AppError('Job is not cancellable', 400, 'NOT_CANCELLABLE');
    }

    await sceneMergeRepository.updateStatus(mergeJobId, { status: 'cancelled' });

    if (job.bullJobId) {
      await removeMergeJob(job.bullJobId).catch(() => { /* ignore if already active */ });
    }

    // Clear scene merge fields so user can re-merge
    await storyRepository.updateScene(job.storyId.toString(), job.sceneIndex, {
      mergeStatus: 'cancelled',
    } as any);

    logger.info('Scene merge job cancelled', { mergeJobId, userId });
  }

  async cancelStoryVideo(storyVideoJobId: string, userId: string): Promise<void> {
    const job = await storyVideoRepository.findById(storyVideoJobId);
    if (!job) throw new AppError('Story video job not found', 404, 'JOB_NOT_FOUND');
    if (job.userId.toString() !== userId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    if (job.status !== 'queued' && job.status !== 'processing') {
      throw new AppError('Job is not cancellable', 400, 'NOT_CANCELLABLE');
    }

    await storyVideoRepository.updateStatus(storyVideoJobId, { status: 'cancelled' });

    if (job.bullJobId) {
      await removeStoryVideoJob(job.bullJobId).catch(() => { /* ignore if already active */ });
    }

    logger.info('Story video job cancelled', { storyVideoJobId, userId });
  }

  async generateStoryVideo(
    storyId: string,
    userId: string,
    transition: TransitionEffect,
    transitionDuration: number,
  ): Promise<{ storyVideoJobId: string }> {
    const story = await this.getStory(storyId, userId);

    const readyScenes = story.scenes.filter(
      (s) => s.mergeStatus === 'done' && s.mergeVideoUrl,
    );

    if (readyScenes.length < 2) {
      throw new AppError(
        'At least 2 scenes with merged videos are required',
        400,
        'NOT_ENOUGH_SCENES',
      );
    }

    // Assign story-scoped identifier: {story-slug}-video
    const videoSlug = slugify(story.title);
    const videoIdentifier = await resolveUniqueId(
      `${videoSlug}-video`,
      (id) => storyVideoRepository.findByIdentifier(id),
    );

    const storyVideoJob = await storyVideoRepository.create({
      userId:             userId as any,
      storyId:            storyId as any,
      identifier:         videoIdentifier,
      transition,
      transitionDuration,
      sceneCount:         readyScenes.length,
      status:             'queued',
      progress:           0,
    } as any);

    const storyVideoJobId = storyVideoJob._id.toString();

    const bullJob = await addStoryVideoJob({
      storyVideoJobId,
      userId,
      storyId,
      transition,
      transitionDuration,
    });

    await storyVideoRepository.updateStatus(storyVideoJobId, { bullJobId: bullJob.id });

    // Write back to story so we can restore state on reload
    await storyRepository.setStoryVideoJobId(storyId, storyVideoJobId);

    logger.info('Story video job enqueued', {
      storyVideoJobId,
      storyId,
      transition,
      sceneCount: readyScenes.length,
      userId,
    });

    return { storyVideoJobId };
  }

  async getStoryVideoStatus(storyVideoJobId: string, userId: string) {
    const job = await storyVideoRepository.findById(storyVideoJobId);
    if (!job) throw new AppError('Story video job not found', 404, 'JOB_NOT_FOUND');
    if (job.userId.toString() !== userId) throw new AppError('Forbidden', 403, 'FORBIDDEN');

    let videoUrl: string | undefined;
    if (job.videoUrl) {
      videoUrl = await storageService.getSignedUrlForStoredUrl(job.videoUrl);
    }

    return {
      storyVideoJobId: job._id.toString(),
      status:          job.status,
      progress:        job.progress,
      videoUrl,
      sceneCount:      job.sceneCount,
      errorMessage:    job.errorMessage,
    };
  }

  async getStoryVideoStream(storyVideoJobId: string, userId: string) {
    const job = await storyVideoRepository.findById(storyVideoJobId);
    if (!job) throw new AppError('Story video job not found', 404, 'JOB_NOT_FOUND');
    if (job.userId.toString() !== userId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    if (!job.videoUrl) throw new AppError('Video not ready', 404, 'VIDEO_NOT_READY');

    const stream = await storageService.getObjectStream(job.videoUrl);
    const filename = `${job.identifier ?? `story-${job.storyId}-video`}.mp4`;
    return { stream, filename };
  }
}

export const storyService = new StoryService();
