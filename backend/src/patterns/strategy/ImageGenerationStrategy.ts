import { IImageProvider } from '../../providers/image/IImageProvider';
import { ImageGenerationRequest, ImageResult } from '../../types/image.types';

export class ImageGenerationStrategy {
  constructor(private readonly provider: IImageProvider) {}

  async execute(request: ImageGenerationRequest): Promise<ImageResult> {
    return this.provider.generateImage(request);
  }
}
