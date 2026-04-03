import axios, { AxiosInstance } from 'axios';
import { IVideoProvider } from './IVideoProvider';
import { VideoGenerationRequest, VideoResult } from '../../types/video.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('grokai-video-provider');

// xAI's API is OpenAI-compatible — base URL differs, model is Aurora
const GROKAI_API_BASE = 'https://api.x.ai/v1';
const POLL_INTERVAL_MS = 4000;
const MAX_POLL_ATTEMPTS = 150;

type GrokVideoStatus = 'queued' | 'processing' | 'succeeded' | 'failed' | 'cancelled';

interface GrokVideoGeneration {
  id: string;
  status: GrokVideoStatus;
  failure_reason?: string;
  data?: Array<{ url: string }>;
  // I2V response may nest the video differently
  output?: { video_url: string };
}

export class GrokAIVideoProvider implements IVideoProvider {
  public readonly name = 'grokai';
  public readonly supportedDurations = [5, 10];
  public readonly supportsImageInput = true;
  private readonly http: AxiosInstance;

  constructor(apiKey: string) {
    this.http = axios.create({
      baseURL: GROKAI_API_BASE,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 60000,
    });
  }

  async generateVideo(request: VideoGenerationRequest): Promise<VideoResult> {
    try {
      logger.info('Starting xAI Grok Aurora video generation', {
        model: request.model,
        jobType: request.jobType,
        duration: request.duration,
      });

      const duration = this.supportedDurations.includes(request.duration)
        ? request.duration
        : 5;

      let generationId: string;

      if (request.jobType === 'image2video' && request.sourceImageUrl) {
        // xAI Aurora image-to-video endpoint (OpenAI-compatible format)
        const { data } = await this.http.post<GrokVideoGeneration>('/video/generations', {
          model: 'aurora',
          prompt: request.prompt,
          image_url: request.sourceImageUrl,
          n_seconds: duration,
          n_variants: 1,
          resolution: this.resolveResolution(request.width, request.height),
          mode: 'image2video',
        });
        generationId = data.id;
      } else {
        // xAI Aurora text-to-video endpoint
        const { data } = await this.http.post<GrokVideoGeneration>('/video/generations', {
          model: 'aurora',
          prompt: request.prompt,
          n_seconds: duration,
          n_variants: 1,
          resolution: this.resolveResolution(request.width, request.height),
        });
        generationId = data.id;
      }

      logger.info('xAI Grok Aurora generation submitted', { generationId });

      const completed = await this.pollForCompletion(generationId);

      // Aurora may return data[].url or output.video_url
      const videoUrl =
        completed.data?.[0]?.url ??
        completed.output?.video_url;

      if (!videoUrl) {
        throw new Error('xAI Grok Aurora returned no video URL');
      }

      // Log the generated video URL
      logger.info('xAI Grok Aurora video URL generated', { url: videoUrl, generationId });

      const buffer = await this.downloadVideo(videoUrl);

      return { videoUrl, buffer };
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail = error.response?.data?.error?.message ?? error.message;
        logger.error('xAI Grok Aurora API error', { status, detail });
        throw new Error(`xAI Grok error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('xAI Grok Aurora video generation failed', { error: message });
      throw new Error(`xAI Grok generation failed: ${message}`);
    }
  }

  private async pollForCompletion(generationId: string): Promise<GrokVideoGeneration> {
    let attempts = 0;

    while (attempts < MAX_POLL_ATTEMPTS) {
      await this.sleep(POLL_INTERVAL_MS);
      attempts++;

      const { data: gen } = await this.http.get<GrokVideoGeneration>(
        `/video/generations/${generationId}`,
      );

      logger.debug('Polling xAI Grok Aurora generation', {
        generationId,
        status: gen.status,
        attempt: attempts,
      });

      if (gen.status === 'succeeded') return gen;

      if (gen.status === 'failed' || gen.status === 'cancelled') {
        throw new Error(
          `xAI Grok generation ${gen.status}: ${gen.failure_reason ?? 'Unknown reason'}`,
        );
      }
    }

    throw new Error('xAI Grok Aurora generation timed out');
  }

  private async downloadVideo(url: string): Promise<Buffer> {
    const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 120000 });
    return Buffer.from(response.data);
  }

  private resolveResolution(width: number, height: number): string {
    if (height > width) return `${width}x${height}`;
    return `${width}x${height}`;
  }

  supportedStyles(): string[] {
    return ['cinematic', 'photorealistic', 'anime', '3d-render', 'documentary', 'slow-motion'];
  }

  supportedResolutions() {
    return [
      { width: 1280, height: 720,  label: 'HD 16:9' },
      { width: 720,  height: 1280, label: 'Portrait 9:16' },
      { width: 1080, height: 1080, label: 'Square 1:1' },
    ];
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
