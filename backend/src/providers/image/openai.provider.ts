import OpenAI from 'openai';
import axios from 'axios';
import { IImageProvider } from './IImageProvider';
import { ImageGenerationRequest, ImageResult, StyleTransferParams } from '../../types/image.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('openai-image-provider');

// Predefined style prompts with placeholders {strength} and {userPrompt}
const STYLE_PROMPTS: Record<string, string> = {
  'anime':
    'Transform this image into a vibrant anime illustration. ' +
    'Use bold outlines, vivid cel-shaded colors, and expressive anime character proportions. ' +
    'Blend strength: {strength}. {userPrompt}',
  'oil-painting':
    'Reimagine this image as a classical oil painting with rich, textured brushstrokes. ' +
    'Apply deep, layered pigments and masterful chiaroscuro lighting typical of Renaissance masters. ' +
    'Blend strength: {strength}. {userPrompt}',
  'watercolor':
    'Convert this image into a delicate watercolor painting. ' +
    'Use soft, transparent washes of color, gentle bleeds, and subtle white paper showing through. ' +
    'Blend strength: {strength}. {userPrompt}',
  'pencil-sketch':
    'Render this image as a detailed pencil sketch. ' +
    'Use fine hatching, cross-hatching, and graphite shading to suggest form and light. ' +
    'Blend strength: {strength}. {userPrompt}',
  'pop-art':
    'Transform this image into bold pop art in the style of Roy Lichtenstein or Andy Warhol. ' +
    'Use flat, saturated primary colors, halftone dot patterns, and strong black outlines. ' +
    'Blend strength: {strength}. {userPrompt}',
  'cyberpunk':
    'Reinterpret this image in a cyberpunk aesthetic. ' +
    'Add neon pink and cyan glows, dark rain-soaked city atmosphere, holographic overlays, and futuristic dystopian detail. ' +
    'Blend strength: {strength}. {userPrompt}',
  'studio-ghibli':
    'Recreate this image in the style of Studio Ghibli animated films. ' +
    'Use soft pastel palettes, hand-painted backgrounds, whimsical nature details, and warm expressive lighting. ' +
    'Blend strength: {strength}. {userPrompt}',
  'comic-book':
    'Transform this image into a dynamic comic-book illustration. ' +
    'Use strong ink outlines, halftone shading, action-oriented composition, and vivid superhero color palettes. ' +
    'Blend strength: {strength}. {userPrompt}',
  'impressionist':
    'Repaint this image in the impressionist style of Monet or Renoir. ' +
    'Use loose, short brushstrokes that capture light and movement, with a soft, dreamlike color palette. ' +
    'Blend strength: {strength}. {userPrompt}',
};

function buildStylePrompt(style: string, strength: number, userPrompt?: string, negativePrompt?: string): string {
  const template = STYLE_PROMPTS[style] ?? `Apply ${style} artistic style. Blend strength: {strength}. {userPrompt}`;
  let prompt = template
    .replace('{strength}', strength.toFixed(1))
    .replace('{userPrompt}', userPrompt ? `Additional guidance: ${userPrompt}.` : '');
  if (negativePrompt) {
    prompt += ` Avoid: ${negativePrompt}.`;
  }
  return prompt.trim();
}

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
    logger.info('Style transfer started', {
      style: params.style,
      strength: params.strength,
      size: `${params.width}x${params.height}`,
      format: params.format,
      hasCustomPrompt: !!params.prompt,
      hasNegativePrompt: !!params.negativePrompt,
      referenceImageUrl: params.referenceImageUrl,
    });

    try {
      logger.debug('Downloading reference image', { url: params.referenceImageUrl });
      const referenceBuffer = await this.downloadImage(params.referenceImageUrl);
      // logger.debug('Reference image downloaded', { bytes: referenceBuffer.byteLength });

      const imageFile = new File([referenceBuffer], 'reference.png', { type: 'image/png' });

      const prompt = buildStylePrompt(params.style, params.strength, params.prompt, params.negativePrompt);
      logger.info('Built style prompt', { prompt });

      const mappedSize = this.mapSize(params.width, params.height) as '256x256' | '512x512' | '1024x1024';
      logger.debug('Sending request to OpenAI images.edit', {
        model: 'dall-e-2',
        size: mappedSize,
        promptLength: prompt.length,
      });

      const response = await this.client.images.edit({
        model: 'dall-e-2',
        image: imageFile,
        prompt,
        n: 1,
        size: mappedSize,
        response_format: 'url',
      });

      logger.debug('OpenAI images.edit response received', {
        resultCount: response.data?.length ?? 0,
      });

      const imageUrl = response.data?.[0]?.url;
      if (!imageUrl) {
        logger.error('No image URL in OpenAI style transfer response', { response: JSON.stringify(response) });
        throw new Error('No image URL returned from OpenAI style transfer');
      }

      logger.info('Style transfer image URL received', { imageUrl });

      logger.debug('Downloading styled image from OpenAI URL');
      const buffer = await this.downloadImage(imageUrl);
      logger.debug('Styled image downloaded', { bytes: buffer.byteLength });

      logger.info('Style transfer completed successfully', {
        style: params.style,
        strength: params.strength,
        imageUrl,
      });

      return { imageUrl, buffer };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Style transfer failed', {
        style: params.style,
        strength: params.strength,
        error: message,
        stack: error instanceof Error ? error.stack : undefined,
      });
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
