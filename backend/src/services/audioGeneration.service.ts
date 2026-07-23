import { JobLike } from '../queue/types';
import { AudioProviderFactory } from '../providers/audio/AudioProviderFactory';
import { storageService } from './storage.service';
import { audioJobRepository } from '../repositories/audioJob.repository';
import { tokenService } from './token.service';
import { createLogger } from '../config/logger';
import { AudioJobData } from '../types/audio.types';

const logger = createLogger('audio-generation-service');

class AudioGenerationService {
  async processJob(job: JobLike<AudioJobData>): Promise<void> {
    const { data } = job;
    const jobId = data.jobId!;

    try {
      await audioJobRepository.updateJobResult(jobId, { status: 'processing', progress: 10 });
      await job.updateProgress(10);

      const provider = AudioProviderFactory.getProvider(data.provider);

      const result = await provider.generateAudio({
        text:     data.text,
        provider: data.provider,
        voiceId:  data.voiceId,
        emotion:  data.emotion,
        speed:    data.speed,
        model:    data.model,
      });

      await job.updateProgress(70);
      await audioJobRepository.updateJobResult(jobId, { progress: 70 });

      const filename = `audio/${data.userId}/${jobId}.${result.extension}`;
      logger.info("Audio file generated ",filename)
      const audioUrl = await storageService.uploadToS3(result.buffer, filename);

      logger.info('[AUDIO_URL] Generated and uploaded to S3', {
        audioUrl,
        jobId,
        userId: data.userId,
        provider: data.provider,
      });

      await audioJobRepository.updateJobResult(jobId, {
        audioUrl,
        status: 'done',
        progress: 100,
        completedAt: new Date(),
      });

      if (!data.isAdminJob) {
        await tokenService.confirmDeduction(data.userId, data.tokenCost);
      }

      await job.updateProgress(100);

      logger.info('Audio job completed', { jobId, userId: data.userId, audioUrl });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      logger.error('Audio job failed', { jobId, error: errorMessage });

      // if (!data.isAdminJob) {
      //   await tokenService.refund(data.userId, data.tokenCost);
      // }

      await audioJobRepository.updateJobResult(jobId, {
        status: 'failed',
        errorMessage,
      });

      throw error;
    }
  }
}

export const audioGenerationService = new AudioGenerationService();
