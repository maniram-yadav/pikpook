import axios, { AxiosInstance } from 'axios';
import { IImageProvider } from './IImageProvider';
import { ImageGenerationRequest, ImageResult, StyleTransferParams } from '../../types/image.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('replicate-provider');

const REPLICATE_API_BASE = 'https://api.replicate.com/v1/predictions';
const POLL_INTERVAL_MS = 2000;
const MAX_POLL_ATTEMPTS = 150; // 5 minutes max

interface ReplicatePrediction {
  id: string;
  status: 'starting' | 'processing' | 'succeeded' | 'failed' | 'canceled';
  output: string[] | string | null;
  error: string | null;
  urls: { get: string };
}

export class ReplicateProvider implements IImageProvider {
  public readonly name = 'replicate';
  private readonly http: AxiosInstance;

  constructor(apiToken: string) {
    this.http = axios.create({
      baseURL: REPLICATE_API_BASE,
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
        Prefer: 'wait',
      },
    });
  }

  async generateImage(request: ImageGenerationRequest): Promise<ImageResult> {
    try {
      logger.info('Creating Replicate prediction', {
        model: request.model,
        size: `${request.width}x${request.height}`,
      });

      const version = this.resolveModelVersion(request.model);

      const input: Record<string, unknown> = {
        prompt: request.enhancedPrompt ?? request.prompt,
        width: request.width,
        height: request.height,
        num_outputs: 1,
        num_inference_steps: request.steps ?? 28,
        guidance_scale: request.cfgScale ?? 7.5,
      };

      if (request.seed !== undefined) {
        input.seed = request.seed;
      }

      if (request.style && request.style !== 'none') {
        input.prompt = `${input.prompt}, ${request.style} style`;
      }

      const createResponse = await this.http.post('', { version, input });
      const prediction = await this.pollForCompletion(createResponse.data as ReplicatePrediction);

      const outputUrl = Array.isArray(prediction.output)
        ? prediction.output[0]
        : prediction.output;

      if (!outputUrl) {
        throw new Error('No output URL from Replicate prediction');
      }

      const buffer = await this.downloadImage(outputUrl);

      logger.info('Image generated successfully with Replicate', {
        predictionId: prediction.id,
      });

      return { imageUrl: outputUrl, buffer };
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail = error.response?.data?.detail ?? error.message;
        logger.error('Replicate API error', { status, detail });
        throw new Error(`Replicate error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Failed to generate image with Replicate', { error: message });
      throw new Error(`Replicate generation failed: ${message}`);
    }
  }

  async styleTransfer(params: StyleTransferParams): Promise<ImageResult> {
    try {
      logger.info('Performing style transfer with Replicate', {
        style: params.style,
        strength: params.strength,
      });

      const version = this.resolveModelVersion(params.model);

      const input: Record<string, unknown> = {
        image: params.referenceImageUrl,
        prompt: params.prompt
          ? `${params.style} style: ${params.prompt}`
          : `Apply ${params.style} style`,
        prompt_strength: params.strength,
        width: params.width,
        height: params.height,
        num_outputs: 1,
        num_inference_steps: 28,
        guidance_scale: 7.5,
      };

      const createResponse = await this.http.post('', { version, input });
      const prediction = await this.pollForCompletion(createResponse.data as ReplicatePrediction);

      const outputUrl = Array.isArray(prediction.output)
        ? prediction.output[0]
        : prediction.output;

      if (!outputUrl) {
        throw new Error('No output URL from Replicate style transfer');
      }

      const buffer = await this.downloadImage(outputUrl);

      logger.info('Style transfer completed with Replicate');
      return { imageUrl: outputUrl, buffer };
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail = error.response?.data?.detail ?? error.message;
        logger.error('Replicate style transfer API error', { status, detail });
        throw new Error(`Replicate style transfer error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Failed style transfer with Replicate', { error: message });
      throw new Error(`Replicate style transfer failed: ${message}`);
    }
  }

  supportedSizes(): string[] {
    return [
      '512x512',
      '768x768',
      '1024x1024',
      '1280x1280',
      '512x768',
      '768x512',
      '768x1024',
      '1024x768',
    ];
  }

  supportedStyles(): string[] {
    return [
      'none',
      'photographic',
      'digital-art',
      'anime',
      'cinematic',
      'fantasy-art',
      'neon-punk',
      'pixel-art',
      'comic-book',
    ];
  }

  private async pollForCompletion(prediction: ReplicatePrediction): Promise<ReplicatePrediction> {
    if (prediction.status === 'succeeded') {
      return prediction;
    }
    if (prediction.status === 'failed') {
      throw new Error(`Prediction failed: ${prediction.error ?? 'Unknown error'}`);
    }

    const pollUrl = prediction.urls.get;
    let attempts = 0;

    while (attempts < MAX_POLL_ATTEMPTS) {
      await this.sleep(POLL_INTERVAL_MS);
      attempts++;

      const response = await this.http.get(pollUrl);
      const updated = response.data as ReplicatePrediction;

      logger.debug('Polling prediction status', {
        id: updated.id,
        status: updated.status,
        attempt: attempts,
      });

      if (updated.status === 'succeeded') {
        return updated;
      }
      if (updated.status === 'failed' || updated.status === 'canceled') {
        throw new Error(
          `Prediction ${updated.status}: ${updated.error ?? 'Unknown error'}`,
        );
      }
    }

    throw new Error('Prediction timed out after maximum poll attempts');
  }

  private async downloadImage(url: string): Promise<Buffer> {
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    return Buffer.from(response.data);
  }

  private resolveModelVersion(model: string): string {
    const versions: Record<string, string> = {
      sdxl: 'da77bc59ee60423279fd632efb4795ab731d9e3ca9705ef3341091fb989b7eaf',
      'flux-1': 'f2ab8a5bfe79f02f0789a146571588970a463b3a2b2dc370b9dc7dea87c0e64f',
    };
    return versions[model] ?? versions['sdxl'];
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
