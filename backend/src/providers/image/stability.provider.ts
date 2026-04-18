import axios from 'axios';
import { IImageProvider } from './IImageProvider';
import { ImageGenerationRequest, ImageResult, StyleTransferParams } from '../../types/image.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('stability-provider');

const STABILITY_API_BASE = 'https://api.stability.ai/v1/generation';

interface StabilityTextPrompt {
  text: string;
  weight: number;
}

interface StabilityArtifact {
  base64: string;
  seed: number;
  finishReason: string;
}

export class StabilityProvider implements IImageProvider {
  public readonly name = 'stability';
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generateImage(request: ImageGenerationRequest): Promise<ImageResult> {
    try {
      const engineId = this.resolveEngine(request.model);
      const { width, height } = this.clampDimensions(request.width, request.height);

      logger.info('Generating image with Stability AI', {
        engine: engineId,
        width,
        height,
        steps: request.steps,
      });

      const textPrompts: StabilityTextPrompt[] = [
        { text: request.enhancedPrompt ?? request.prompt, weight: 1 },
      ];

      if (request.style && request.style !== 'none') {
        textPrompts.push({ text: `${request.style} style`, weight: 0.5 });
      }

      const response = await axios.post(
        `${STABILITY_API_BASE}/${engineId}/text-to-image`,
        {
          text_prompts: textPrompts,
          cfg_scale: request.cfgScale ?? 7,
          steps: request.steps ?? 30,
          width,
          height,
          samples: 1,
          seed: request.seed ?? 0,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
        },
      );

      const artifacts: StabilityArtifact[] = response.data.artifacts;
      if (!artifacts || artifacts.length === 0) {
        throw new Error('No artifacts returned from Stability AI');
      }

      const artifact = artifacts[0];
      if (artifact.finishReason === 'ERROR') {
        throw new Error('Stability AI returned an error artifact');
      }

      const buffer = Buffer.from(artifact.base64, 'base64');
      const imageUrl = `data:image/png;base64,${artifact.base64}`;

      logger.info('Image generated successfully with Stability AI', {
        seed: artifact.seed,
        finishReason: artifact.finishReason,
      });

      return { imageUrl, buffer };
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail = error.response?.data?.message ?? error.message;
        logger.error('Stability AI API error', { status, detail });
        throw new Error(`Stability AI error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Failed to generate image with Stability AI', { error: message });
      throw new Error(`Stability AI generation failed: ${message}`);
    }
  }

  async styleTransfer(params: StyleTransferParams): Promise<ImageResult> {
    try {
      const engineId = this.resolveEngine(params.model);

      logger.info('Performing style transfer with Stability AI', {
        engine: engineId,
        style: params.style,
        strength: params.strength,
      });

      const imageResponse = await axios.get(params.referenceImageUrl, {
        responseType: 'arraybuffer',
      });
      const initImageBase64 = Buffer.from(imageResponse.data).toString('base64');

      const textPrompts: StabilityTextPrompt[] = [
        { text: `${params.style} style`, weight: 1 },
      ];
      if (params.prompt) {
        textPrompts.push({ text: params.prompt, weight: 0.8 });
      }

      const response = await axios.post(
        `${STABILITY_API_BASE}/${engineId}/image-to-image`,
        {
          text_prompts: textPrompts,
          init_image: initImageBase64,
          image_strength: 1 - params.strength,
          cfg_scale: 7,
          steps: 30,
          samples: 1,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
        },
      );

      const artifacts: StabilityArtifact[] = response.data.artifacts;
      if (!artifacts || artifacts.length === 0) {
        throw new Error('No artifacts returned from Stability AI style transfer');
      }

      const artifact = artifacts[0];
      const buffer = Buffer.from(artifact.base64, 'base64');
      const imageUrl = `data:image/png;base64,${artifact.base64}`;

      logger.info('Style transfer completed with Stability AI');
      return { imageUrl, buffer };
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail = error.response?.data?.message ?? error.message;
        logger.error('Stability AI style transfer API error', { status, detail });
        throw new Error(`Stability AI style transfer error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Failed style transfer with Stability AI', { error: message });
      throw new Error(`Stability AI style transfer failed: ${message}`);
    }
  }

  supportedSizes(): string[] {
    return [
      '512x512',
      '768x768',
      '1024x1024',
      '512x768',
      '768x512',
      '768x1024',
      '1024x768',
    ];
  }

  supportedStyles(): string[] {
    return [
      'none',
      'enhance',
      'anime',
      'photographic',
      'digital-art',
      'comic-book',
      'fantasy-art',
      'analog-film',
      'neon-punk',
      'isometric',
      'low-poly',
      'origami',
      'line-art',
      'cinematic',
      '3d-model',
      'pixel-art',
    ];
  }

  private resolveEngine(model: string): string {
    const engines: Record<string, string> = {
      'stable-diffusion-xl': 'stable-diffusion-xl-1024-v1-0',
      'stable-diffusion-v1-6': 'stable-diffusion-v1-6',
      sdxl: 'stable-diffusion-xl-1024-v1-0',
    };
    return engines[model] ?? 'stable-diffusion-xl-1024-v1-0';
  }

  private clampDimensions(width: number, height: number): { width: number; height: number } {
    const validSizes = [512, 768, 1024];
    const clamp = (val: number) =>
      validSizes.reduce((prev, curr) =>
        Math.abs(curr - val) < Math.abs(prev - val) ? curr : prev,
      );
    return { width: clamp(width), height: clamp(height) };
  }
}
