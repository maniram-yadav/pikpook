import { IPaymentProvider } from './IPaymentProvider';
import { AppError } from '../../middleware/errorHandler';

export class PaymentProviderFactory {
  private static readonly providers = new Map<string, IPaymentProvider>();

  static register(name: string, provider: IPaymentProvider): void {
    PaymentProviderFactory.providers.set(name, provider);
  }

  static getProvider(name: string): IPaymentProvider {
    const provider = PaymentProviderFactory.providers.get(name);
    if (!provider) {
      throw new AppError(
        `Payment provider "${name}" not found. Available: ${[...PaymentProviderFactory.providers.keys()].join(', ')}`,
        400,
        'PROVIDER_NOT_FOUND',
      );
    }
    return provider;
  }

  static listProviders(): string[] {
    return [...PaymentProviderFactory.providers.keys()];
  }
}
