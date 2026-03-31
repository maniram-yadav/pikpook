import Stripe from 'stripe';
import { IPaymentProvider } from './IPaymentProvider';
import { CreateIntentParams, PaymentIntent, WebhookEvent } from '../../types/payment.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('stripe-provider');

export class StripeProvider implements IPaymentProvider {
  public readonly name = 'stripe';
  private readonly stripe: Stripe;
  private readonly webhookSecret: string;

  constructor(secretKey: string, webhookSecret: string) {
    this.stripe = new Stripe(secretKey, { apiVersion: '2024-12-18.acacia' });
    this.webhookSecret = webhookSecret;
  }

  async createPaymentIntent(params: CreateIntentParams): Promise<PaymentIntent> {
    try {
      logger.info('Creating Stripe payment intent', {
        userId: params.userId,
        amountUsd: params.amountUsd,
      });

      const amountCents = Math.round(params.amountUsd * 100);

      const intent = await this.stripe.paymentIntents.create({
        amount: amountCents,
        currency: 'usd',
        metadata: {
          ...params.metadata,
          userId: params.userId,
        },
      });

      logger.info('Stripe payment intent created', { intentId: intent.id });

      return {
        id: intent.id,
        clientSecret: intent.client_secret ?? undefined,
        amount: params.amountUsd,
        currency: 'usd',
        provider: 'stripe',
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Failed to create Stripe payment intent', { error: message });
      throw new Error(`Stripe payment intent failed: ${message}`);
    }
  }

  async verifyWebhook(payload: unknown, signature: string): Promise<WebhookEvent> {
    try {
      logger.info('Verifying Stripe webhook');

      const rawBody = typeof payload === 'string' ? payload : JSON.stringify(payload);
      const event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        this.webhookSecret,
      );

      let type: WebhookEvent['type'];
      if (event.type === 'payment_intent.succeeded') {
        type = 'payment.success';
      } else if (event.type === 'payment_intent.payment_failed') {
        type = 'payment.failed';
      } else {
        throw new Error(`Unhandled Stripe event type: ${event.type}`);
      }

      const intent = event.data.object as Stripe.PaymentIntent;

      logger.info('Stripe webhook verified', {
        eventType: event.type,
        intentId: intent.id,
      });

      return {
        type,
        paymentId: intent.id,
        userId: intent.metadata.userId ?? '',
        amountUsd: intent.amount / 100,
        metadata: intent.metadata as Record<string, string>,
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Stripe webhook verification failed', { error: message });
      throw new Error(`Stripe webhook verification failed: ${message}`);
    }
  }

  async refund(paymentId: string, amount: number): Promise<void> {
    try {
      logger.info('Creating Stripe refund', { paymentId, amount });

      const amountCents = Math.round(amount * 100);

      await this.stripe.refunds.create({
        payment_intent: paymentId,
        amount: amountCents,
      });

      logger.info('Stripe refund created successfully', { paymentId });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Stripe refund failed', { error: message, paymentId });
      throw new Error(`Stripe refund failed: ${message}`);
    }
  }
}
