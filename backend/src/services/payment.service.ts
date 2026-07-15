import { PaymentProviderFactory } from '../providers/payment/PaymentProviderFactory';
import { tokenService } from './token.service';
import { emailService } from './email.service';
import { transactionRepository } from '../repositories/transaction.repository';
import { userRepository } from '../repositories/user.repository.factory';
import { config } from '../config';
import { createLogger } from '../config/logger';
import { AppError } from '../middleware/errorHandler';
import { PaymentIntent, RechargePackage, WebhookEvent } from '../types/payment.types';

const logger = createLogger('payment-service');

class PaymentService {
  private readonly rechargePackages: RechargePackage[] = [
    {
      id: 'starter',
      name: 'Starter',
      priceUsd: 5,
      tokens: 5000,
      bonusPercent: 0,
    },
    {
      id: 'creator',
      name: 'Creator',
      priceUsd: 10,
      tokens: 11000,
      bonusPercent: 10,
    },
    {
      id: 'pro',
      name: 'Pro',
      priceUsd: 25,
      tokens: 30000,
      bonusPercent: 20,
    },
    {
      id: 'studio',
      name: 'Studio',
      priceUsd: 50,
      tokens: 65000,
      bonusPercent: 30,
    },
  ];

  getPackages(): RechargePackage[] {
    return this.rechargePackages;
  }

  async initiateRecharge(
    userId: string,
    packageId: string,
  ): Promise<PaymentIntent> {
    const pkg = this.rechargePackages.find((p) => p.id === packageId);
    if (!pkg) {
      throw new AppError('Invalid package ID', 400, 'INVALID_PACKAGE');
    }

    const provider = PaymentProviderFactory.getProvider(config.paymentProvider);

    const paymentIntent = await provider.createPaymentIntent({
      amountUsd: pkg.priceUsd,
      userId,
      metadata: {
        packageId: pkg.id,
        tokens: String(pkg.tokens),
        userId,
      },
    });

    logger.info('Recharge initiated', {
      userId,
      packageId: pkg.id,
      amountUsd: pkg.priceUsd,
      paymentIntentId: paymentIntent.id,
    });

    return paymentIntent;
  }

  async handleWebhook(
    provider: string,
    payload: unknown,
    signature: string,
  ): Promise<void> {
    const paymentProvider = PaymentProviderFactory.getProvider(provider);

    const event = await paymentProvider.verifyWebhook(payload, signature);

    logger.info('Webhook event received', {
      type: event.type,
      paymentId: event.paymentId,
      provider,
    });

    if (event.type === 'payment.success') {
      await this.onPaymentSuccess(
        event.userId,
        event.amountUsd,
        event.paymentId,
      );
    } else {
      logger.warn('Payment failed event', {
        paymentId: event.paymentId,
        userId: event.userId,
      });
      await this.onPaymentFailure(event);
    }
  }

  private async onPaymentSuccess(
    userId: string,
    amountUsd: number,
    paymentId: string,
  ): Promise<void> {
    // Find the matching package by price to get the token amount
    const pkg = this.rechargePackages.find((p) => p.priceUsd === amountUsd);
    const tokens = pkg
      ? pkg.tokens
      : Math.floor(amountUsd * config.tokensPerUsd);

    await tokenService.credit(userId, tokens, paymentId);

    logger.info('Payment success processed', {
      userId,
      amountUsd,
      tokens,
      paymentId,
    });

    const user = await userRepository.findById(userId);
    if (user) {
      void emailService.sendPaymentSuccessEmail(
        user.name,
        user.email,
        pkg?.name ?? 'Recharge',
        amountUsd,
        tokens,
      );
    }
  }

  private async onPaymentFailure(event: WebhookEvent): Promise<void> {
    const user = await userRepository.findById(event.userId);
    if (!user) return;

    const pkg = this.rechargePackages.find((p) => p.priceUsd === event.amountUsd);
    void emailService.sendPaymentFailureEmail(user.name, user.email, pkg?.name ?? 'Recharge');
  }
}

export const paymentService = new PaymentService();
