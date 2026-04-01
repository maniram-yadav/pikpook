import OpenAI from 'openai';
import axios from 'axios';
import { IImageProvider } from './IImageProvider';
import { ImageGenerationRequest, ImageResult, StyleTransferParams } from '../../types/image.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('openai-image-provider');

export class OpenAIImageProvider implements IImageProvider {
  public readonly name = 'openai';
  private readonly client: OpenAI;

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey });
  }

  async generateImage(request: ImageGenerationRequest): Promise<ImageResult> {
    try {
      logger.info('Generating image with DALL-E 3', {
        prompt: request.prompt.substring(0, 80),
        size: `${request.width}x${request.height}`,
        style: request.style,
      });

      const size = this.mapSize(request.width, request.height);
      const style = this.mapStyle(request.style);

      const response = await this.client.images.generate({
        model: 'dall-e-3',
        prompt: request.enhancedPrompt ?? request.prompt,
        n: 1,
        size,
        style,
        response_format: 'url',
      });

      const imageUrl = response.data?.[0]?.url;
      if (!imageUrl) {
        logger.error("Image url not available ")
        throw new Error('No image URL returned from OpenAI');
      }
      logger.info('Image generated with url '+imageUrl);
      const buffer = await this.downloadImage(imageUrl);

      logger.info('Image generated successfully');
      return { imageUrl, buffer };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Failed to generate image with OpenAI', { error: message });
      throw new Error(`OpenAI image generation failed: ${message}`);
    }
  }

  async styleTransfer(params: StyleTransferParams): Promise<ImageResult> {
    try {
      logger.info('Performing style transfer with OpenAI', {
        style: params.style,
        strength: params.strength,
      });

      const referenceBuffer = await this.downloadImage(params.referenceImageUrl);
      const imageFile = new File([referenceBuffer], 'reference.png', { type: 'image/png' });

      const prompt = params.prompt
        ? `Apply ${params.style} style (strength ${params.strength}): ${params.prompt}`
        : `Apply ${params.style} style with strength ${params.strength}`;

      const response = await this.client.images.edit({
        model: 'dall-e-2',
        image: imageFile,
        prompt,
        n: 1,
        size: this.mapSize(params.width, params.height) as '256x256' | '512x512' | '1024x1024',
        response_format: 'url',
      });

      const imageUrl = response.data?.[0]?.url;
      if (!imageUrl) {
        throw new Error('No image URL returned from OpenAI style transfer');
      }

      const buffer = await this.downloadImage(imageUrl);

      logger.info('Style transfer completed successfully');
      return { imageUrl, buffer };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Failed to perform style transfer with OpenAI', { error: message });
      throw new Error(`OpenAI style transfer failed: ${message}`);
    }
  }

  supportedSizes(): string[] {
    return ['1024x1024', '1024x1792', '1792x1024'];
  }

  supportedStyles(): string[] {
    return ['vivid', 'natural'];
  }

  private mapSize(width: number, height: number): '1024x1024' | '1024x1792' | '1792x1024' {
    if (width > height) return '1792x1024';
    if (height > width) return '1024x1792';
    return '1024x1024';
  }

  private mapStyle(style: string): 'vivid' | 'natural' {
    if (style === 'natural') return 'natural';
    return 'vivid';
  }

  private async downloadImage(url: string): Promise<Buffer> {
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    return Buffer.from(response.data);
  }
}
