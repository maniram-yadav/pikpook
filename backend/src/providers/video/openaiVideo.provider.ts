import axios, { AxiosInstance } from 'axios';
import { IVideoProvider } from './IVideoProvider';
import { VideoGenerationRequest, VideoResult } from '../../types/video.types';
import { createLogger } from '../../config/logger';
import { AppError } from '../../middleware/errorHandler';

const logger = createLogger('openai-video-provider');

const OPENAI_API_BASE = 'https://api.openai.com/v1';
const POLL_INTERVAL_MS = 5000;
const MAX_POLL_ATTEMPTS = 120; // 10 minutes max

type SoraStatus = 'queued' | 'preprocessing' | 'processing' | 'succeeded' | 'failed';

interface SoraGeneration {
  id: string;
  status: SoraStatus;
  failure_reason?: string;
  data?: Array<{ url: string; width: number; height: number }>;
}

// Sora resolution mapping
const RESOLUTION_MAP: Record<string, string> = {
  '1920x1080': '1920x1080',
  '1280x720':  '1280x720',
  '1080x1920': '1080x1920',
  '720x1280':  '720x1280',
  '1080x1080': '1080x1080',
  '720x720':   '720x720',
};

function resolveResolution(width: number, height: number): string {
  const key = `${width}x${height}`;
  return RESOLUTION_MAP[key] ?? '1280x720';
}

export class OpenAIVideoProvider implements IVideoProvider {
  public readonly name = 'openai';
  public readonly supportedDurations = [5, 10, 15, 20];
  // Sora public API is T2V only; I2V is in preview/enterprise only
  public readonly supportsImageInput = false;
  private readonly http: AxiosInstance;

  constructor(apiKey: string) {
    this.http = axios.create({
      baseURL: OPENAI_API_BASE,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 60000,
    });
  }

  async generateVideo(request: VideoGenerationRequest): Promise<VideoResult> {
    if (request.jobType === 'image2video') {
      throw new AppError(
        'OpenAI Sora image-to-video is not yet available in the public API. Use text-to-video instead.',
        400,
        'UNSUPPORTED_JOB_TYPE',
      );
    }

    try {
      logger.info('Starting OpenAI Sora video generation', {
        model: request.model,
        duration: request.duration,
        resolution: `${request.width}x${request.height}`,
      });

      const duration = this.supportedDurations.includes(request.duration)
        ? request.duration
        : 5;

      const resolution = resolveResolution(request.width, request.height);

      // Submit generation job
      const { data: generation } = await this.http.post<SoraGeneration>('/video/generations', {
        model: 'sora-1.0-hd',
        prompt: request.prompt,
        n_seconds: duration,
        n_variants: 1,
        resolution,
      });

      logger.info('OpenAI Sora generation submitted', { generationId: generation.id });

      const completed = await this.pollForCompletion(generation.id);
      const videoUrl = completed.data?.[0]?.url;
      logger.info('OpenAI Sora generation completed : ' , { generationId: generation.id, videoUrl });
      if (!videoUrl) {
        throw new Error('OpenAI Sora returned no video URL');
      }

      // Log the generated video URL
      logger.info('OpenAI Sora video URL generated', { url: videoUrl, generationId: completed.id });

      const buffer = await this.downloadVideo(videoUrl);

      return { videoUrl, buffer };
    } catch (error: unknown) {
      if (error instanceof AppError) throw error;
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail = error.response?.data?.error?.message ?? error.message;
        logger.error('OpenAI Sora API error', { status, detail });
        throw new Error(`OpenAI Sora error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('OpenAI Sora video generation failed', { error: message });
      throw new Error(`OpenAI Sora generation failed: ${message}`);
    }
  }

  private async pollForCompletion(generationId: string): Promise<SoraGeneration> {
    let attempts = 0;

    while (attempts < MAX_POLL_ATTEMPTS) {
      await this.sleep(POLL_INTERVAL_MS);
      attempts++;

      const { data: gen } = await this.http.get<SoraGeneration>(
        `/video/generations/${generationId}`,
      );

      logger.debug('Polling OpenAI Sora generation', {
        generationId,
        status: gen.status,
        attempt: attempts,
      });

      if (gen.status === 'succeeded') return gen;

      if (gen.status === 'failed') {
        throw new Error(
          `OpenAI Sora generation failed: ${gen.failure_reason ?? 'Unknown reason'}`,
        );
      }
    }

    throw new Error('OpenAI Sora generation timed out');
  }

  private async downloadVideo(url: string): Promise<Buffer> {
    const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 120000 });
    return Buffer.from(response.data);
  }

  supportedStyles(): string[] {
    return ['cinematic', 'photorealistic', 'anime', '3d-render', 'documentary'];
  }

  supportedResolutions() {
    return [
      { width: 1920, height: 1080, label: 'Full HD 16:9' },
      { width: 1280, height: 720,  label: 'HD 16:9' },
      { width: 1080, height: 1920, label: 'Portrait 9:16' },
      { width: 720,  height: 1280, label: 'Portrait HD 9:16' },
      { width: 1080, height: 1080, label: 'Square 1:1' },
    ];
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
