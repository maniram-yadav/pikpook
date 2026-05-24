import axios, { AxiosInstance } from 'axios';
import { IVideoProvider } from './IVideoProvider';
import { VideoGenerationRequest, VideoResult } from '../../types/video.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('google-video-provider');

const GOOGLE_AI_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const VEO3_MODEL = 'veo-3.1-generate-preview';
const POLL_INTERVAL_MS = 10000; // match Java SDK: Thread.sleep(10000)
const MAX_POLL_ATTEMPTS = 60;   // 10 minutes max (60 × 10s)

interface GoogleVideoOperation {
  name: string;
  done: boolean;
  error?: { code: number; message: string };
  response?: {
    generatedVideos?: Array<{
      video: {
        uri?: string;
        mimeType?: string;
        videoBytes?: string; // base64-encoded, present when inline bytes are returned
      };
      safetyAttributes?: unknown;
    }>;
  };
}

interface Veo3VideoRequest {
  prompt: {
    text: string;
    image?: {
      bytesBase64Encoded: string;
      mimeType: string;
    };
  };
  generateVideoConfig: {
    durationSeconds?: number;
    aspectRatio?: string;
    personGeneration?: string;
    numberOfVideos?: number;
    mediaResolution?: string;
    generateAudio?: boolean;
  };
}

function resolveAspectRatio(width: number, height: number): string {
  if (height > width) return '9:16';
  if (width === height) return '1:1';
  return '16:9';
}

export class GoogleVideoProvider implements IVideoProvider {
  public readonly name = 'google';
  public readonly supportedDurations = [5, 6, 7, 8];
  public readonly supportsImageInput = true;
  private readonly http: AxiosInstance;
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.http = axios.create({
      baseURL: GOOGLE_AI_BASE,
      timeout: 60000,
    });
  }

  async generateVideo(request: VideoGenerationRequest): Promise<VideoResult> {
    try {
      logger.info('Starting Google Veo 3 video generation', {
        jobType: request.jobType,
        duration: request.duration,
      });

      const body =
        request.jobType === 'image2video'
          ? await this.buildImageToVideoBody(request)
          : this.buildTextToVideoBody(request);

      const { data: operation } = await this.http.post<GoogleVideoOperation>(
        `/models/${VEO3_MODEL}:generateVideo`,
        body,
        { params: { key: this.apiKey } },
      );

      logger.info('Google Veo 3 operation created', { operationName: operation.name });

      const completed = await this.pollOperation(operation.name);

      const generated = completed.response?.generatedVideos?.[0]?.video;
      if (!generated) {
        throw new Error('Google Veo 3 returned no video');
      }

      const buffer = generated.videoBytes
        ? Buffer.from(generated.videoBytes, 'base64')
        : await this.downloadVideo(generated.uri!);

      logger.info('Google Veo 3 video generated', {
        source: generated.videoBytes ? 'inline-bytes' : 'uri',
        url: generated.uri ?? 'inline',
        operationName: operation.name,
      });

      return { videoUrl: generated.uri ?? '', buffer };
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;

        // Axios may return the body as a Buffer when the request config uses
        // arraybuffer responseType, or as a plain string — parse defensively.
        let data: unknown = error.response?.data;
        if (Buffer.isBuffer(data)) {
          const buf = data;
          try { data = JSON.parse(buf.toString()); } catch { data = buf.toString(); }
        } else if (typeof data === 'string') {
          try { data = JSON.parse(data); } catch { /* keep as string */ }
        }

        const parsed = data as Record<string, unknown> | undefined;
        const detail =
          (parsed?.error as Record<string, unknown> | undefined)?.message as string | undefined ??
          parsed?.message as string | undefined ??
          (typeof data === 'string' ? data : undefined) ??
          error.message;

        logger.error('Google Veo 3 API error', { status, detail, raw: data });

        if (status === 403) {
          throw new Error(
            `Google Veo 3 error (403): ${detail}. ` +
            `Check that GOOGLE_VIDEO_API_KEY has Veo 3 access enabled in Google AI Studio ` +
            `and that the project has billing active.`,
          );
        }

        throw new Error(`Google Veo 3 error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Google Veo 3 generation failed', { error: message });
      throw new Error(`Google Veo 3 generation failed: ${message}`);
    }
  }

  // Text-to-video: prompt only, no image — mirrors Java: generateVideos(model, prompt, null, null)
  private buildTextToVideoBody(request: VideoGenerationRequest): Veo3VideoRequest {
    return {
      prompt: { text: request.prompt },
      generateVideoConfig: this.buildVideoConfig(request),
    };
  }

  // Image-to-video: prompt + base64 image — mirrors Java: generateVideos(model, prompt, image, null)
  private async buildImageToVideoBody(request: VideoGenerationRequest): Promise<Veo3VideoRequest> {
    if (!request.sourceImageUrl) {
      throw new Error('sourceImageUrl is required for image-to-video generation');
    }

    const imgResponse = await axios.get(request.sourceImageUrl, {
      responseType: 'arraybuffer',
      timeout: 30000,
    });
    const base64 = Buffer.from(imgResponse.data).toString('base64');
    const mimeType = request.sourceImageUrl.endsWith('.png') ? 'image/png' : 'image/jpeg';

    return {
      prompt: {
        text: request.prompt,
        image: { bytesBase64Encoded: base64, mimeType },
      },
      generateVideoConfig: this.buildVideoConfig(request),
    };
  }

  private buildVideoConfig(request: VideoGenerationRequest): Veo3VideoRequest['generateVideoConfig'] {
    const duration = this.supportedDurations.includes(request.duration) ? request.duration : 5;
    return {
      durationSeconds: duration,
      aspectRatio: resolveAspectRatio(request.width, request.height),
      mediaResolution: this.resolveMediaResolution(request.width),
      personGeneration: 'allow_adult',
      numberOfVideos: 1,
      generateAudio: true,
    };
  }

  private async pollOperation(operationName: string): Promise<GoogleVideoOperation> {
    let attempts = 0;

    while (attempts < MAX_POLL_ATTEMPTS) {
      await this.sleep(POLL_INTERVAL_MS);
      attempts++;

      const path = operationName.startsWith('/') ? operationName : `/${operationName}`;
      const { data: op } = await this.http.get<GoogleVideoOperation>(path, {
        params: { key: this.apiKey },
      });

      logger.debug('Polling Google Veo 3 operation', {
        operationName,
        done: op.done,
        attempt: attempts,
      });

      if (op.done) {
        if (op.error) {
          throw new Error(`Google Veo 3 operation failed: ${op.error.message}`);
        }
        return op;
      }
    }

    throw new Error('Google Veo 3 operation timed out');
  }

  private async downloadVideo(uri: string): Promise<Buffer> {
    const url = uri.includes('?') ? `${uri}&key=${this.apiKey}` : `${uri}?key=${this.apiKey}`;
    const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 120000 });
    return Buffer.from(response.data);
  }

  private resolveMediaResolution(width: number): string {
    if (width >= 1920) return 'MEDIA_RESOLUTION_HIGH';
    if (width >= 1280) return 'MEDIA_RESOLUTION_MEDIUM';
    return 'MEDIA_RESOLUTION_LOW';
  }

  supportedStyles(): string[] {
    return ['cinematic', 'photorealistic', 'documentary', '3d-render', 'anime'];
  }

  supportedResolutions() {
    return [
      { width: 1920, height: 1080, label: 'Full HD 16:9' },
      { width: 1280, height: 720,  label: 'HD 16:9' },
      { width: 720,  height: 1280, label: 'Portrait 9:16' },
      { width: 1080, height: 1080, label: 'Square 1:1' },
    ];
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
