import axios, { AxiosInstance } from 'axios';
import FormData from 'form-data';
import { IVideoProvider } from './IVideoProvider';
import { VideoGenerationRequest, VideoResult } from '../../types/video.types';
import { createLogger } from '../../config/logger';
import { AppError } from '../../middleware/errorHandler';

const logger = createLogger('stability-video-provider');

const STABILITY_API_BASE = 'https://api.stability.ai/v2beta';
const POLL_INTERVAL_MS = 4000;
const MAX_POLL_ATTEMPTS = 150;

export class StabilityVideoProvider implements IVideoProvider {
  public readonly name = 'stability';
  public readonly supportedDurations = [3, 4];
  public readonly supportsImageInput = true;
  private readonly http: AxiosInstance;

  constructor(apiKey: string) {
    this.http = axios.create({
      baseURL: STABILITY_API_BASE,
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      timeout: 30000,
    });
  }

  async generateVideo(request: VideoGenerationRequest): Promise<VideoResult> {
    if (request.jobType === 'text2video') {
      throw new AppError(
        'Stable Video Diffusion only supports image-to-video generation',
        400,
        'UNSUPPORTED_JOB_TYPE',
      );
    }

    if (!request.sourceImageUrl) {
      throw new AppError('sourceImageUrl is required for SVD image-to-video', 400, 'MISSING_SOURCE_IMAGE');
    }

    try {
      logger.info('Starting Stability SVD video generation', {
        duration: request.duration,
        size: `${request.width}x${request.height}`,
      });

      // Download the source image to send as form data
      const imageResponse = await axios.get(request.sourceImageUrl, {
        responseType: 'arraybuffer',
        timeout: 30000,
      });
      const imageBuffer = Buffer.from(imageResponse.data);

      const form = new FormData();
      form.append('image', imageBuffer, { filename: 'image.png', contentType: 'image/png' });
      form.append('seed', '0');
      form.append('cfg_scale', '1.8');
      form.append('motion_bucket_id', '127');

      const { data: startData } = await this.http.post('/image-to-video', form, {
        headers: { ...form.getHeaders() },
      });

      const generationId: string = startData.id;
      logger.info('Stability SVD generation started', { generationId });

      const buffer = await this.pollForResult(generationId);

      // For SVD, the video comes back as raw bytes — we store them and log the internal path
      logger.info('Stability SVD video URL generated', { generationId });

      return { videoUrl: `svd://${generationId}`, buffer };
    } catch (error: unknown) {
      if (error instanceof AppError) throw error;
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail = error.response?.data?.message ?? error.message;
        logger.error('Stability SVD API error', { status, detail });
        throw new Error(`Stability SVD error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Stability SVD video generation failed', { error: message });
      throw new Error(`Stability SVD generation failed: ${message}`);
    }
  }

  private async pollForResult(generationId: string): Promise<Buffer> {
    let attempts = 0;

    while (attempts < MAX_POLL_ATTEMPTS) {
      await this.sleep(POLL_INTERVAL_MS);
      attempts++;

      logger.debug('Polling Stability SVD result', { generationId, attempt: attempts });

      const response = await this.http.get(`/image-to-video/result/${generationId}`, {
        headers: { Accept: 'video/*' },
        responseType: 'arraybuffer',
        validateStatus: (s) => s === 200 || s === 202,
      });

      if (response.status === 200) {
        return Buffer.from(response.data);
      }
      // 202 = still processing
    }

    throw new Error('Stability SVD generation timed out');
  }

  supportedStyles(): string[] {
    return ['photorealistic', 'cinematic'];
  }

  supportedResolutions() {
    return [
      { width: 1024, height: 576, label: 'HD 16:9' },
      { width: 576, height: 1024, label: 'Portrait 9:16' },
    ];
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
