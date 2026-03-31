import { ImageGenerationRequest, ImageResult, StyleTransferParams } from '../../types/image.types';

export interface IImageProvider {
  readonly name: string;
  generateImage(request: ImageGenerationRequest): Promise<ImageResult>;
  styleTransfer?(params: StyleTransferParams): Promise<ImageResult>;
  supportedSizes(): string[];
  supportedStyles(): string[];
}
