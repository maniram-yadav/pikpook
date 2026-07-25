import { JobLike } from '../queue/types';
import { VideoProviderFactory } from '../providers/video/VideoProviderFactory';
import { storageService } from '../services/storage.service';
import { videoJobRepository } from '../repositories/videoJob.repository';
import { tokenService } from '../services/token.service';
import { jobEvents } from '../patterns/observer/JobEventEmitter';
import { createLogger } from '../config/logger';
import { VideoJobData, VideoResult, VideoGenerationRequest } from '../types/video.types';

const logger = createLogger('video-generation-service');

class VideoGenerationService {
  async processJob(job: JobLike<VideoJobData>): Promise<VideoResult> {
    const { data } = job;
    const jobId = data.jobId!;

    try {
      const providerKey = data.model.split('/')[0];
      const provider = VideoProviderFactory.getProvider(providerKey);

      await job.updateProgress(10);
      jobEvents.emitProgress(jobId, 10);

      // Build prompt — append text overlay description if provided
      // NOTE: For actual pixel-level text burn-in, FFmpeg post-processing would be applied here.
      // For now, we describe the overlay in the prompt so the AI model attempts to render it.
      let prompt = data.prompt;
      if (data.textOverlay?.text) {
        const ov = data.textOverlay;
        prompt += `\n\nText overlay: "${ov.text}" positioned at ${ov.position}, ${ov.fontSize}px ${ov.style} font, color ${ov.color}`;
      }
      let  signedImageUrl : string | undefined = undefined

      if(data.sourceImageUrl){
        signedImageUrl = await storageService.getSignedUrlForStoredUrl(data.sourceImageUrl) 
      }

      const request: VideoGenerationRequest = {
        jobType: data.jobType,
        prompt,
        model: data.model,
        style: data.style,
        width: data.width,
        height: data.height,
        duration: data.duration,
        fps: data.fps,
        sourceImageUrl: signedImageUrl ,
        textOverlay: data.textOverlay ?? undefined,
      };

      const result = await provider.generateVideo(request);

      await job.updateProgress(70);
      jobEvents.emitProgress(jobId, 70);

      // Upload video buffer to S3
      const filename = `videos/${data.userId}/${jobId}.mp4`;
      const videoUrl = await storageService.uploadToS3(result.buffer!, filename);

      // Log the S3 video URL prominently
      logger.info('[VIDEO_URL] Generated and uploaded to S3', {
        videoUrl,
        jobId,
        userId: data.userId,
        model: data.model,
        duration: data.duration,
      });

      await videoJobRepository.updateJobResult(jobId, {
        videoUrl,
        status: 'done',
        completedAt: new Date(),
        progress: 100,
      });

      if (!data.isAdminJob) {
        await tokenService.confirmDeduction(data.userId, data.tokenCost);
      }

      await job.updateProgress(100);
      jobEvents.emitDone(jobId, videoUrl);

      logger.info('Video job completed successfully', {
        jobId,
        userId: data.userId,
        model: data.model,
        videoUrl,
      });

      return { videoUrl };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      logger.error('Video job processing failed', { jobId, userId: data.userId, error: errorMessage });

      // if (!data.isAdminJob) {
      //   await tokenService.refund(data.userId, data.tokenCost);
      // }

      await videoJobRepository.updateJobResult(jobId, {
        status: 'failed',
        errorMessage,
      });

      jobEvents.emitFailed(jobId, errorMessage);

      throw error;
    }
  }
}

export const videoGenerationService = new VideoGenerationService();
