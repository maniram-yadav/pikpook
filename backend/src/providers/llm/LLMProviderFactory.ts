import { ILLMProvider } from './ILLMProvider';
import { AppError } from '../../middleware/errorHandler';

export class LLMProviderFactory {
  private static readonly providers = new Map<string, ILLMProvider>();

  static register(name: string, provider: ILLMProvider): void {
    LLMProviderFactory.providers.set(name, provider);
  }

  static getProvider(name: string): ILLMProvider {
    const provider = LLMProviderFactory.providers.get(name);
    if (!provider) {
      throw new AppError(
        `LLM provider "${name}" not found. Available: ${[...LLMProviderFactory.providers.keys()].join(', ')}`,
        400,
        'PROVIDER_NOT_FOUND',
      );
    }
    return provider;
  }

  static listProviders(): string[] {
    return [...LLMProviderFactory.providers.keys()];
  }
}
