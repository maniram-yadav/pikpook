import { GoogleGenAI } from '@google/genai';
import { IImageProvider } from './IImageProvider';
import { ImageGenerationRequest, ImageResult, StyleTransferParams } from '../../types/image.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('google-gemini-provider');

// Gemini 2.0 Flash native image generation — accessible via standard Gemini API key
const GEMINI_IMAGE_MODEL = 'gemini-3-pro-image-preview';

const STYLE_TEMPLATES: Record<string, string> = {
  cinematic:
    'Cinematic photograph. Dramatic film-quality lighting, anamorphic lens flare, shallow depth of field, ' +
    'wide-angle composition, movie-grade color grading, volumetric atmosphere, epic framing. {userPrompt}',

  photorealistic:
    'Hyper-realistic photograph. Ultra-sharp 8K detail, studio-quality lighting with realistic shadows, ' +
    'physically accurate textures and materials, shot on a professional DSLR camera, true-to-life colors. {userPrompt}',

  anime:
    'High-quality anime illustration. Bold confident outlines, vibrant cel-shaded colors, ' +
    'expressive anime-style character proportions, clean lineart, dynamic composition, ' +
    'inspired by top anime studios such as Ufotable and Kyoto Animation. {userPrompt}',

  'oil-painting':
    'Classical oil painting. Rich impasto brushstrokes, deep layered pigments, masterful chiaroscuro lighting, ' +
    'Renaissance composition, warm varnished palette, museum-quality fine art. {userPrompt}',

  watercolor:
    'Delicate watercolor painting. Soft transparent washes of color, gentle wet-on-wet bleeds, ' +
    'white paper shining through, loose impressionistic linework, dreamy atmospheric light. {userPrompt}',

  'digital-art':
    'Professional digital concept art. Vibrant saturated colors, precise clean linework, ' +
    'dramatic rim lighting and environmental storytelling, highly detailed render, ' +
    'trending on ArtStation, concept-art studio quality. {userPrompt}',

  sketch:
    'Detailed pencil and charcoal sketch. Expressive hand-drawn linework, fine hatching and cross-hatching, ' +
    'graphite value shading, textured paper grain, raw artistic energy. {userPrompt}',

  '3d-render':
    'Photorealistic 3D render. Ray-traced global illumination, physically based rendering (PBR) materials, ' +
    'cinematic studio lighting, ultra-high polygon detail, rendered in Blender / Unreal Engine quality. {userPrompt}',

  'pixel-art':
    '16-bit pixel art. Clean pixel-perfect grid, limited retro color palette, ' +
    'expressive sprite-style illustration, nostalgic SNES / Mega Drive aesthetic, hand-placed pixels with careful dithering. {userPrompt}',

  'graphite-sketch':
    'Ultra-realistic graphite pencil portrait, highly detailed features, drawn in fine pencil sketch style, ' +
    'smooth shading, soft gradients, cross-hatching, studio lighting with gentle shadows, ' +
    'high contrast but natural tones, sharp focus, realistic proportions. {userPrompt}',
};

function applyStyleTemplate(style: string, prompt: string): string {
  const template = STYLE_TEMPLATES[style];
  if (!template) return prompt;
  return template.replace('{userPrompt}', prompt).trim();
}

export class GoogleImagenProvider implements IImageProvider {
  public readonly name = 'google';
  private readonly client: GoogleGenAI;

  constructor(apiKey: string) {
    this.client = new GoogleGenAI({ apiKey });
  }

  async generateImage(request: ImageGenerationRequest): Promise<ImageResult> {
    try {
      const basePrompt = request.enhancedPrompt ?? request.prompt;
      const styledPrompt = applyStyleTemplate(request.style, basePrompt);

      logger.info('Generating image with Google Gemini Flash', {
        style: request.style,
        size: `${request.width}x${request.height}`,
        promptPreview: styledPrompt.substring(0, 150),
      });

      const response = await this.client.models.generateContent({
        model: GEMINI_IMAGE_MODEL,
        contents: styledPrompt,
        config: {
          responseModalities: ['IMAGE'],
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const imagePart = parts.find(
        (p: any) => p.inlineData?.mimeType?.startsWith('image/'),
      );

      if (!imagePart?.inlineData?.data) {
        throw new Error('No image returned from Google Gemini Flash');
      }

      const buffer = Buffer.from(imagePart.inlineData.data, 'base64');
      const imageUrl = `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;

      logger.info('Image generated successfully with Google Gemini Flash');
      return { imageUrl, buffer };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Failed to generate image with Google Gemini Flash', { error: message });
      throw new Error(`Google Gemini generation failed: ${message}`);
    }
  }

  async styleTransfer(params: StyleTransferParams): Promise<ImageResult> {
    const styleHint = STYLE_TEMPLATES[params.style]
      ? applyStyleTemplate(params.style, params.prompt ?? '')
      : `${params.style} style. ${params.prompt ?? ''}`;

    const prompt = [
      styleHint,
      params.negativePrompt ? `Avoid: ${params.negativePrompt}.` : '',
    ]
      .filter(Boolean)
      .join(' ')
      .trim();

    logger.info('Style transfer via prompt (Gemini Flash is text-to-image only)', {
      style: params.style,
      promptPreview: prompt.substring(0, 150),
    });

    return this.generateImage({
      prompt,
      model: params.model,
      style: params.style,
      width: params.width,
      height: params.height,
      jobType: 'style-transfer',
      format: params.format,
      steps: 30,
      cfgScale: 7,
      outputFormat: params.format,
      count: 1,
    });
  }

  supportedSizes(): string[] {
    return ['1024x1024', '1365x768', '768x1365', '1536x864', '864x1536'];
  }

  supportedStyles(): string[] {
    return Object.keys(STYLE_TEMPLATES);
  }
}
