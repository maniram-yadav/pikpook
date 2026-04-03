import { IImageProvider } from './IImageProvider';
import { AppError } from '../../middleware/errorHandler';

export class ImageProviderFactory {
  private static readonly providers = new Map<string, IImageProvider>();

  static register(name: string, provider: IImageProvider): void {
    ImageProviderFactory.providers.set(name, provider);
  }

  static getProvider(name: string): IImageProvider {
    const provider = ImageProviderFactory.providers.get(name);
    if (!provider) {
      throw new AppError(
        `Image provider "${name}" not found. Available: ${[...ImageProviderFactory.providers.keys()].join(', ')}`,
        400,
        'PROVIDER_NOT_FOUND',
      );
    }
    return provider;
  }

  static listProviders(): string[] {
    return [...ImageProviderFactory.providers.keys()];
  }
}
