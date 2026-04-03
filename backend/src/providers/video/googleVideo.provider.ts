import axios, { AxiosInstance } from 'axios';
import { IVideoProvider } from './IVideoProvider';
import { VideoGenerationRequest, VideoResult } from '../../types/video.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('google-video-provider');

// Google AI Studio (Gemini) endpoint for Veo 2
const GOOGLE_AI_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const POLL_INTERVAL_MS = 5000;
const MAX_POLL_ATTEMPTS = 120; // 10 minutes max

interface GoogleVideoOperation {
  name: string;
  done: boolean;
  error?: { code: number; message: string };
  response?: {
    generatedSamples?: Array<{
      video: { uri: string; mimeType: string };
      safetyAttributes?: unknown;
    }>;
  };
}

interface GoogleVideoRequest {
  model: string;
  contents: Array<{
    parts: Array<{ text?: string; inline_data?: { mime_type: string; data: string } }>;
  }>;
  generationConfig: {
    mediaResolution?: string;
    durationSeconds?: number;
    aspectRatio?: string;
    personGeneration?: string;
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
      logger.info('Starting Google Veo 2 video generation', {
        model: request.model,
        jobType: request.jobType,
        duration: request.duration,
      });

      const duration = this.supportedDurations.includes(request.duration)
        ? request.duration
        : 5;

      const aspectRatio = resolveAspectRatio(request.width, request.height);

      // Build the parts array — text prompt always present, image optional (I2V)
      const parts: GoogleVideoRequest['contents'][0]['parts'] = [
        { text: request.prompt },
      ];

      if (request.jobType === 'image2video' && request.sourceImageUrl) {
        // Fetch the source image and base64-encode it for the inline_data field
        const imgResponse = await axios.get(request.sourceImageUrl, {
          responseType: 'arraybuffer',
          timeout: 30000,
        });
        const base64 = Buffer.from(imgResponse.data).toString('base64');
        // Detect content type from URL or default to jpeg
        const mimeType = request.sourceImageUrl.endsWith('.png') ? 'image/png' : 'image/jpeg';
        parts.unshift({ inline_data: { mime_type: mimeType, data: base64 } });
      }

      const body: GoogleVideoRequest = {
        model: 'veo-2.0-generate-001',
        contents: [{ parts }],
        generationConfig: {
          durationSeconds: duration,
          aspectRatio,
          mediaResolution: this.resolveMediaResolution(request.width),
          personGeneration: 'allow_adult',
        },
      };

      // Submit the generation — returns a long-running operation
      const { data: operation } = await this.http.post<GoogleVideoOperation>(
        `/models/veo-2.0-generate-001:generateVideo`,
        body,
        { params: { key: this.apiKey } },
      );

      logger.info('Google Veo 2 operation created', { operationName: operation.name });

      const completed = await this.pollOperation(operation.name);

      const videoUri = completed.response?.generatedSamples?.[0]?.video?.uri;
      if (!videoUri) {
        throw new Error('Google Veo 2 returned no video URI');
      }

      // Log the generated video URL
      logger.info('Google Veo 2 video URL generated', { url: videoUri, operationName: operation.name });

      const buffer = await this.downloadVideo(videoUri);

      return { videoUrl: videoUri, buffer };
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail =
          error.response?.data?.error?.message ??
          error.response?.data?.message ??
          error.message;
        logger.error('Google Veo 2 API error', { status, detail });
        throw new Error(`Google Veo 2 error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Google Veo 2 video generation failed', { error: message });
      throw new Error(`Google Veo 2 generation failed: ${message}`);
    }
  }

  private async pollOperation(operationName: string): Promise<GoogleVideoOperation> {
    let attempts = 0;

    while (attempts < MAX_POLL_ATTEMPTS) {
      await this.sleep(POLL_INTERVAL_MS);
      attempts++;

      // Strip the base URL prefix if present in operation name
      const path = operationName.startsWith('/')
        ? operationName
        : `/${operationName}`;

      const { data: op } = await this.http.get<GoogleVideoOperation>(path, {
        params: { key: this.apiKey },
      });

      logger.debug('Polling Google Veo 2 operation', {
        operationName,
        done: op.done,
        attempt: attempts,
      });

      if (op.done) {
        if (op.error) {
          throw new Error(`Google Veo 2 operation failed: ${op.error.message}`);
        }
        return op;
      }
    }

    throw new Error('Google Veo 2 operation timed out');
  }

  private async downloadVideo(uri: string): Promise<Buffer> {
    // Google video URIs may require the API key
    const url = uri.includes('?') ? `${uri}&key=${this.apiKey}` : `${uri}?key=${this.apiKey}`;
    const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 120000 });
    return Buffer.from(response.data);
  }

  private resolveMediaResolution(width: number): string {
    if (width >= 1920) return '1080p';
    if (width >= 1280) return '720p';
    return '480p';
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
