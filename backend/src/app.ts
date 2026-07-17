import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config';
import { createLogger } from './config/logger';
import { requestLogger } from './middleware/requestLogger';
import { generalLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';
import routes from './routes';
import { ImageProviderFactory } from './providers/image/ImageProviderFactory';
import { OpenAIImageProvider } from './providers/image/openai.provider';
import { StabilityProvider } from './providers/image/stability.provider';
import { ReplicateProvider } from './providers/image/replicate.provider';
import { GoogleImagenProvider } from './providers/image/google.provider';
import { LLMProviderFactory } from './providers/llm/LLMProviderFactory';
import { OpenAILLMProvider } from './providers/llm/openai-llm.provider';
import { AnthropicProvider } from './providers/llm/anthropic.provider';
import { PaymentProviderFactory } from './providers/payment/PaymentProviderFactory';
import { StripeProvider } from './providers/payment/stripe.provider';
import { RazorpayProvider } from './providers/payment/razorpay.provider';
import { CashfreeProvider } from './providers/payment/cashfree.provider';

const logger = createLogger('app');

const app = express();

// Security & parsing middleware
app.use(helmet());
app.use(
  cors({
    origin: config.frontendUrl,
    credentials: true,
  }),
);
app.use(morgan(config.isProduction ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));

// Request logging
app.use(requestLogger);


// Rate limiting
app.use(generalLimiter);

// Routes
app.use(routes);

// Error handler (must be last)
app.use(errorHandler);

// Register image providers based on config
if (config.openaiApiKey) {
  ImageProviderFactory.register('openai', new OpenAIImageProvider(config.openaiApiKey));
  logger.info('Registered OpenAI image provider');
}
if (config.stabilityApiKey) {
  ImageProviderFactory.register('stability', new StabilityProvider(config.stabilityApiKey));
  logger.info('Registered Stability image provider');
}
if (config.replicateApiToken) {
  ImageProviderFactory.register('replicate', new ReplicateProvider(config.replicateApiToken));
  logger.info('Registered Replicate image provider');
}
if (config.googleAiApiKey) {
  ImageProviderFactory.register('google', new GoogleImagenProvider(config.googleAiApiKey));
  logger.info('Registered Google Imagen provider');
}

// Register LLM providers based on config
if (config.openaiApiKey) {
  LLMProviderFactory.register('openai', new OpenAILLMProvider(config.openaiApiKey));
  logger.info('Registered OpenAI LLM provider');
}
if (config.anthropicApiKey) {
  LLMProviderFactory.register('anthropic', new AnthropicProvider(config.anthropicApiKey));
  logger.info('Registered Anthropic LLM provider');
}

// Register payment providers based on config
if (config.stripeSecretKey && config.stripeWebhookSecret) {
  PaymentProviderFactory.register(
    'stripe',
    new StripeProvider(config.stripeSecretKey, config.stripeWebhookSecret),
  );
  logger.info('Registered Stripe payment provider');
}
if (config.razorpayKeyId && config.razorpayKeySecret) {
  PaymentProviderFactory.register(
    'razorpay',
    new RazorpayProvider(config.razorpayKeyId, config.razorpayKeySecret, ''),
  );
  logger.info('Registered Razorpay payment provider');
}
if (config.cashfree.appId && config.cashfree.secretKey) {
  PaymentProviderFactory.register(
    'cashfree',
    new CashfreeProvider(
      config.cashfree.appId,
      config.cashfree.secretKey,
      config.cashfree.webhookSecret,
      config.cashfree.sandboxMode,
    ),
  );
  logger.info('Registered Cashfree payment provider');
}

export default app;
