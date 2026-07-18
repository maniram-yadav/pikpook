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
      priceUsd: 499,
      tokens: 550,
      bonusPercent: 0,
    },
    {
      id: 'creator',
      name: 'Creator',
      priceUsd: 1499,
      tokens: 1750,
      bonusPercent: 17,
    },
    {
      id: 'pro',
      name: 'Pro',
      priceUsd: 2999,
      tokens: 3800,
      bonusPercent: 27,
    },
    {
      id: 'studio',
      name: 'Studio',
      priceUsd: 5999,
      tokens: 8000,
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
