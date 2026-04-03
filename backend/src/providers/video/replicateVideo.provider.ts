import axios, { AxiosInstance } from 'axios';
import { IVideoProvider } from './IVideoProvider';
import { VideoGenerationRequest, VideoResult } from '../../types/video.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('replicate-video-provider');

const REPLICATE_API_BASE = 'https://api.replicate.com/v1';
const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 200;

interface ReplicatePrediction {
  id: string;
  status: 'starting' | 'processing' | 'succeeded' | 'failed' | 'canceled';
  output: string | string[] | null;
  error: string | null;
  urls: { get: string };
}

export class ReplicateVideoProvider implements IVideoProvider {
  public readonly name = 'replicate';
  public readonly supportedDurations = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  public readonly supportsImageInput = true;
  private readonly http: AxiosInstance;

  constructor(apiToken: string) {
    this.http = axios.create({
      baseURL: REPLICATE_API_BASE,
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
        Prefer: 'wait=5',
      },
      timeout: 30000,
    });
  }

  async generateVideo(request: VideoGenerationRequest): Promise<VideoResult> {
    try {
      logger.info('Starting Replicate video generation', {
        model: request.model,
        jobType: request.jobType,
        duration: request.duration,
      });

      const numFrames = Math.min(request.duration * 24, 240);

      let prediction: ReplicatePrediction;

      if (request.jobType === 'image2video' && request.sourceImageUrl) {
        const { data } = await this.http.post<ReplicatePrediction>(
          '/models/wan-ai/wan2.1-i2v-480p/predictions',
          {
            input: {
              prompt: request.prompt,
              image: request.sourceImageUrl,
              num_frames: numFrames,
              fps: request.fps ?? 24,
              guidance_scale: 5,
            },
          },
        );
        prediction = data;
      } else {
        const { data } = await this.http.post<ReplicatePrediction>(
          '/models/wan-ai/wan2.1-t2v-480p/predictions',
          {
            input: {
              prompt: request.prompt,
              num_frames: numFrames,
              fps: request.fps ?? 24,
              width: request.width ?? 848,
              height: request.height ?? 480,
              guidance_scale: 5,
            },
          },
        );
        prediction = data;
      }

      const completed = await this.pollForCompletion(prediction);

      const rawOutput = Array.isArray(completed.output)
        ? completed.output[0]
        : completed.output;

      if (!rawOutput) {
        throw new Error('No output URL from Replicate video prediction');
      }

      const videoUrl = String(rawOutput);

      // Log the generated video URL
      logger.info('Replicate video URL generated', { url: videoUrl, predictionId: completed.id });

      const buffer = await this.downloadVideo(videoUrl);

      return { videoUrl, buffer };
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail = error.response?.data?.detail ?? error.message;
        logger.error('Replicate video API error', { status, detail });
        throw new Error(`Replicate error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Replicate video generation failed', { error: message });
      throw new Error(`Replicate video generation failed: ${message}`);
    }
  }

  private async pollForCompletion(prediction: ReplicatePrediction): Promise<ReplicatePrediction> {
    if (prediction.status === 'succeeded') return prediction;
    if (prediction.status === 'failed') {
      throw new Error(`Prediction failed: ${prediction.error ?? 'Unknown'}`);
    }

    const pollUrl = prediction.urls.get;
    let attempts = 0;

    while (attempts < MAX_POLL_ATTEMPTS) {
      await this.sleep(POLL_INTERVAL_MS);
      attempts++;

      const { data: updated } = await this.http.get<ReplicatePrediction>(pollUrl);

      logger.debug('Polling Replicate video prediction', {
        id: updated.id,
        status: updated.status,
        attempt: attempts,
      });

      if (updated.status === 'succeeded') return updated;
      if (updated.status === 'failed' || updated.status === 'canceled') {
        throw new Error(`Prediction ${updated.status}: ${updated.error ?? 'Unknown'}`);
      }
    }

    throw new Error('Replicate video prediction timed out');
  }

  private async downloadVideo(url: string): Promise<Buffer> {
    const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 120000 });
    return Buffer.from(response.data);
  }

  supportedStyles(): string[] {
    return ['none', 'cinematic', 'anime', 'photorealistic', '3d-render', 'pixel-art'];
  }

  supportedResolutions() {
    return [
      { width: 848, height: 480, label: '480p 16:9' },
      { width: 480, height: 848, label: '480p 9:16' },
      { width: 480, height: 480, label: '480p 1:1' },
    ];
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
