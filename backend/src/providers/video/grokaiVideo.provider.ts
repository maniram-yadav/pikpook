import axios, { AxiosInstance } from 'axios';
import { IVideoProvider } from './IVideoProvider';
import { VideoGenerationRequest, VideoResult } from '../../types/video.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('grokai-video-provider');

const GROKAI_API_BASE = 'https://api.x.ai/v1';
const POLL_INTERVAL_MS = 4000;
const MAX_POLL_ATTEMPTS = 150;

type GrokVideoStatus = 'pending' | 'done' | 'expired' | 'failed';
type GrokAspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '3:4' | '3:2' | '2:3';
type GrokResolution = '480p' | '720p' | '1080p';

interface GrokVideoGenerationResponse {
  request_id: string;
}

interface GrokVideoStatusResponse {
  status: GrokVideoStatus;
  model?: string;
  video?: {
    url: string;
    duration?: number;
    respect_moderation?: boolean;
  };
  error?: {
    code: string;
    message: string;
  };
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
    logger.info("Configured the api key as :  ",apiKey);
  }

  async generateVideo(request: VideoGenerationRequest): Promise<VideoResult> {
    try {
      logger.info('Starting xAI Grok video generation', {
        model: request.model,
        jobType: request.jobType,
        duration: request.duration,
      });

      const duration = this.supportedDurations.includes(request.duration)
        ? request.duration
        : 5;
      const aspectRatio = this.resolveAspectRatio(request.width, request.height);
      const resolution = this.resolveResolution(request.width, request.height);
      const isImageToVideo = request.jobType === 'image2video' && !!request.sourceImageUrl;

      // 720 image-to-video is only available on grok-imagine-video-1.5
      const model =
        isImageToVideo && resolution === '720p' ? 'grok-imagine-video-1.5' : 'grok-imagine-video';

      const payload: Record<string, unknown> = {
        model,
        prompt: request.prompt,
        duration,
        aspect_ratio: aspectRatio,
        resolution,
      };

      if (isImageToVideo) {
        payload.image = {"url":request.sourceImageUrl};
      }
      logger.info("Sending request to generate Video : ", payload)
      const { data } = await this.http.post<GrokVideoGenerationResponse>(
        '/videos/generations',
        payload,
      );

      const requestId = data.request_id;
      logger.info('xAI Grok generation submitted', { requestId, model });

      const completed = await this.pollForCompletion(requestId);

      const videoUrl = completed.video?.url;
      if (!videoUrl) {
        throw new Error('xAI Grok returned no video URL');
      }

      logger.info('xAI Grok video URL generated', { url: videoUrl, requestId });

      const buffer = await this.downloadVideo(videoUrl);

      return { videoUrl, buffer };
    } catch (error: unknown) {
      logger.error("XAPI Error : ",error)
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail = error.response?.data?.error?.message ?? error.message;
        logger.error('xAI Grok API error', { status, detail });
        throw new Error(`xAI Grok error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('xAI Grok video generation failed', { error: message });
      throw new Error(`xAI Grok generation failed: ${message}`);
    }
  }

  private async pollForCompletion(requestId: string): Promise<GrokVideoStatusResponse> {
    let attempts = 0;

    while (attempts < MAX_POLL_ATTEMPTS) {
      await this.sleep(POLL_INTERVAL_MS);
      attempts++;

      const { data: gen } = await this.http.get<GrokVideoStatusResponse>(
        `/videos/${requestId}`,
      );

      logger.debug('Polling xAI Grok video generation', {
        requestId,
        status: gen.status,
        attempt: attempts,
      });

      if (gen.status === 'done') return gen;

      if (gen.status === 'failed' || gen.status === 'expired') {
        throw new Error(
          `xAI Grok generation ${gen.status}: ${gen.error?.message ?? 'Unknown reason'}`,
        );
      }
    }

    throw new Error('xAI Grok generation timed out');
  }

  private async downloadVideo(url: string): Promise<Buffer> {
    const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 120000 });
    return Buffer.from(response.data);
  }

  private resolveResolution(width: number, height: number): GrokResolution {
    const maxDimension = Math.max(width, height);
    // if (maxDimension >= 1080) return '1080p';
    if (maxDimension >= 720) return '720p';
    return '480p';
  }

  private resolveAspectRatio(width: number, height: number): GrokAspectRatio {
    const ratio = width / height;
    const supported: Array<{ value: GrokAspectRatio; ratio: number }> = [
      { value: '1:1', ratio: 1 },
      { value: '16:9', ratio: 16 / 9 },
      { value: '9:16', ratio: 9 / 16 },
      { value: '4:3', ratio: 4 / 3 },
      { value: '3:4', ratio: 3 / 4 },
      { value: '3:2', ratio: 3 / 2 },
      { value: '2:3', ratio: 2 / 3 },
    ];

    return supported.reduce((closest, candidate) =>
      Math.abs(candidate.ratio - ratio) < Math.abs(closest.ratio - ratio) ? candidate : closest,
    ).value;
  }

  supportedStyles(): string[] {
    return ['cinematic', 'photorealistic', 'anime', '3d-render', 'documentary', 'slow-motion'];
  }

  supportedResolutions() {
    return [
      { width: 1280, height: 720, label: 'HD 16:9' },
      { width: 720, height: 1280, label: 'Portrait 9:16' },
      { width: 1080, height: 1080, label: 'Square 1:1' },
    ];
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
