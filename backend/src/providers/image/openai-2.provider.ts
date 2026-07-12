import OpenAI from 'openai';
import axios from 'axios';
import { IImageProvider } from './IImageProvider';
import { ImageGenerationRequest, ImageResult, StyleTransferParams } from '../../types/image.types';
import { createLogger } from '../../config/logger';
import sharp from 'sharp';

const logger = createLogger('openai-image-provider');

/**
 * Descriptive prompt templates for text-to-image generation.
 * Each template wraps the user's raw prompt with visual style guidance.
 * Placeholder: {userPrompt}
 */
const IMAGE_GENERATION_STYLE_TEMPLATES: Record<string, string> = {
  cinematic:
    'Cinematic photograph. Dramatic film-quality lighting, anamorphic lens flare, shallow depth of field, ' +
    'wide-angle composition, movie-grade color grading, volumetric atmosphere, epic framing. ' +
    '{userPrompt}',

  photorealistic:
    'Hyper-realistic photograph. Ultra-sharp 8K detail, studio-quality lighting with realistic shadows, ' +
    'physically accurate textures and materials, shot on a professional DSLR camera, true-to-life colors. ' +
    '{userPrompt}',

  anime:
    'High-quality anime illustration. Bold confident outlines, vibrant cel-shaded colors, ' +
    'expressive anime-style character proportions, clean lineart, dynamic composition, ' +
    'inspired by top anime studios such as Ufotable and Kyoto Animation. ' +
    '{userPrompt}',

  'oil-painting':
    'Classical oil painting. Rich impasto brushstrokes, deep layered pigments, masterful chiaroscuro lighting, ' +
    'Renaissance composition, warm varnished palette, museum-quality fine art. ' +
    '{userPrompt}',

  watercolor:
    'Delicate watercolor painting. Soft transparent washes of color, gentle wet-on-wet bleeds, ' +
    'white paper shining through, loose impressionistic linework, dreamy atmospheric light. ' +
    '{userPrompt}',

  'digital-art':
    'Professional digital concept art. Vibrant saturated colors, precise clean linework, ' +
    'dramatic rim lighting and environmental storytelling, highly detailed render, ' +
    'trending on ArtStation, concept-art studio quality. ' +
    '{userPrompt}',

  sketch:
    'Detailed pencil and charcoal sketch. Expressive hand-drawn linework, fine hatching and cross-hatching, ' +
    'graphite value shading, textured paper grain, raw artistic energy, ' +
    'in the style of a master draughtsman. ' +
    '{userPrompt}',

  '3d-render':
    'Photorealistic 3D render. Ray-traced global illumination, physically based rendering (PBR) materials, ' +
    'cinematic studio lighting, ultra-high polygon detail, subsurface scattering on organic surfaces, ' +
    'rendered in Blender / Unreal Engine quality. ' +
    '{userPrompt}',

  'pixel-art':
    '16-bit pixel art. Clean pixel-perfect grid, limited retro color palette, ' +
    'expressive sprite-style illustration, nostalgic SNES / Mega Drive aesthetic, ' +
    'hand-placed pixels with careful dithering. ' +
    '{userPrompt}',
  'graphite-sketch':
    'Ultra-realistic graphite pencil portrait , highly detailed  features,   '+
    'drawn in fine pencil sketch style, smooth shading, soft gradients, cross-hatching, ' +
    'studio lighting with gentle shadows, high contrast but natural tones, ' +
    'sharp focus, realistic proportions, professional sketch illustration' + 
    '{userPrompt}',
    'graphite-sketch-1':`
    clean geometric structure, well-defined forms, modern minimalist design, 
studio lighting with gentle shadows, high contrast but natural tones,
    drawn in monochrome line art style, precise CAD-style outlines, 
    fine thin lines, subtle soft shading, ambient occlusion, 
    technical illustration aesthetic, 

    front or three-quarter view, balanced composition, 
    isolated subject, minimal background, light gray or white backdrop, 
    with optional subtle environmental elements in soft sketch style, 

    sharp focus, realistic proportions, professional sketch illustration
    ultra-detailed, high resolution, clean and elegant, 
    realistic proportions, sharp focus, professional visualization
    Highly detailed illustration of scene : {userPrompt}`,
};

/**
 * Wrap the user prompt with the selected style template.
 * Falls back to the plain prompt if no template exists for the style.
 */
function applyGenerationStyle(style: string, userPrompt: string): string {
  const template = IMAGE_GENERATION_STYLE_TEMPLATES[style];
  if (!template) return userPrompt;
  return template.replace('{userPrompt}', userPrompt).trim();
}

// Predefined style prompts for style-transfer with placeholders {strength} and {userPrompt}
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
      // Build a style-enriched prompt from the predefined template
      const basePrompt = request.enhancedPrompt ?? request.prompt;
      const styledPrompt = applyGenerationStyle(request.style, basePrompt);

      logger.info('Generating image with DALL-E 3', {
        style: request.style,
        size: `${request.width}x${request.height}`,
        promptPreview: styledPrompt.substring(0, 150),
      });

      const size = this.mapSize(request.width, request.height);
      // 'photorealistic' maps better to 'natural'; all artistic styles use 'vivid'
      const dalleStyle = request.style === 'photorealistic' ? 'natural' : 'vivid';

      const response = await this.client.images.generate({
        model: 'dall-e-3',
        prompt: styledPrompt,
        n: 1,
        size,
        style: dalleStyle,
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

      const mappedSize = this.mapEditSize(params.width, params.height);
      logger.debug('Sending request to OpenAI images.edit', {
        model: 'gpt-image-1',
        size: mappedSize,
        promptLength: prompt.length,
      });

      const response = await this.client.images.edit({
        model: 'gpt-image-1',
        image: imageFile,
        prompt,
        n: 1,
        size: mappedSize,
      });

      logger.debug('OpenAI images.edit response received', {
        resultCount: response.data?.length ?? 0,
      });

      const item = response.data?.[0];
      if (!item) {
        logger.error('No data in OpenAI style transfer response');
        throw new Error('No image returned from OpenAI style transfer');
      }

      let buffer: Buffer;
      let imageUrl: string;

      if (item.b64_json) {
        buffer = Buffer.from(item.b64_json, 'base64');
        imageUrl = `data:image/png;base64,${item.b64_json}`;
      } else if (item.url) {
        imageUrl = item.url;
        buffer = await this.downloadImage(imageUrl);
      } else {
        throw new Error('No image URL or base64 in OpenAI style transfer response');
      }

      logger.info('Style transfer completed successfully', { style: params.style, strength: params.strength });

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

  private mapEditSize(width: number, height: number): '1024x1024' | '1024x1536' | '1536x1024' {
    if (width > height) return '1536x1024';
    if (height > width) return '1024x1536';
    return '1024x1024';
  }

  private mapSize(width: number, height: number): '1024x1024' | '1024x1792' | '1792x1024' {
    if (width > height) return '1792x1024';
    if (height > width) return '1024x1792';
    return '1024x1024';
  }

  private async downloadImage(url: string): Promise<Buffer> {
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    return Buffer.from(response.data);
  }
}
