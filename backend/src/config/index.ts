import { z } from 'zod';
import dotenv from 'dotenv';
import dotenvExpand from 'dotenv-expand';

dotenvExpand.expand(dotenv.config());

const envSchema = z.object({
  PORT: z.string().default('4000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  // Which database backend stores user accounts.
  DB_PROVIDER: z.enum(['mongo', 'postgres']).default('mongo'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  // Which backend powers the job queues (image/audio/video/merge/story-video).
  // 'redis' uses BullMQ + Redis (durable, multi-process). 'memory' uses an
  // in-process in-memory queue (no external dependency, state lost on restart,
  // single-process only) — handy for local dev or environments without Redis.
  QUEUE_DRIVER: z.enum(['redis', 'memory']).default('redis'),
  REDIS_URL: z.string().optional(),

  // PostgreSQL / Google Cloud SQL
  POSTGRES_URL: z.string().optional(),
  POSTGRES_HOST: z.string().optional(),
  POSTGRES_PORT: z.string().default('5432'),
  POSTGRES_USER: z.string().optional(),
  POSTGRES_PASSWORD: z.string().optional(),
  POSTGRES_DB: z.string().optional(),
  POSTGRES_SSL: z.enum(['true', 'false']).default('false'),
  CLOUD_SQL_CONNECTION_NAME: z.string().optional(),
  POSTGRES_WEBHOOK_SECRET: z.string().optional(),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  ACCESS_TOKEN_EXPIRES_IN: z.string().default('24h'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'),

  IMAGE_PROVIDER: z.enum(['openai', 'stability', 'replicate', 'google']).default('openai'),
  OPENAI_API_KEY: z.string().optional(),
  STABILITY_API_KEY: z.string().optional(),
  REPLICATE_API_TOKEN: z.string().optional(),
  RUNWAY_API_KEY: z.string().optional(),
  KLING_API_KEY: z.string().optional(),
  GROKAI_API_KEY: z.string().optional(),
  GOOGLE_AI_API_KEY: z.string().optional(),
  GOOGLE_VIDEO_API_KEY: z.string().optional(),
  ELEVENLABS_API_KEY: z.string().optional(),
  GOOGLE_TTS_API_KEY: z.string().optional(),

  LLM_PROVIDER: z.enum(['openai', 'anthropic']).default('openai'),
  ANTHROPIC_API_KEY: z.string().optional(),

  PAYMENT_PROVIDER: z.enum(['stripe', 'razorpay', 'cashfree']).default('stripe'),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  CASHFREE_APP_ID: z.string().optional(),
  CASHFREE_SECRET_KEY: z.string().optional(),
  CASHFREE_WEBHOOK_SECRET: z.string().optional(),
  CASHFREE_SANDBOX_MODE: z.enum(['true', 'false']).default('true'),

  AWS_REGION: z.string().min(1, 'AWS_REGION is required'),
  AWS_ACCESS_KEY_ID: z.string().min(1, 'AWS_ACCESS_KEY_ID is required'),
  AWS_SECRET_ACCESS_KEY: z.string().min(1, 'AWS_SECRET_ACCESS_KEY is required'),
  S3_BUCKET_NAME: z.string().min(1, 'S3_BUCKET_NAME is required'),

  TOKENS_PER_USD: z.string().default('1000'),
  MIN_RECHARGE_USD: z.string().default('5'),

  FRONTEND_URL: z.string().default('http://localhost:3000'),
  BACKEND_URL: z.string().default('http://localhost:4000'),
  // Allowed CORS origin(s). Comma-separated for multiple origins.
  // Falls back to FRONTEND_URL when not set.
  CORS_URL: z.string().optional(),

  // Transactional email
  // 'smtp'   -> EMAIL_USER + EMAIL_PASSWORD (e.g. a Gmail App Password)
  // 'oauth2' -> EMAIL_USER + GMAIL_CLIENT_ID/SECRET/REFRESH_TOKEN (Google Cloud OAuth2 client)
  EMAIL_STRATEGY: z.enum(['smtp', 'oauth2']).default('smtp'),
  EMAIL_HOST: z.string().default('smtp.gmail.com'),
  EMAIL_PORT: z.string().default('587'),
  EMAIL_SECURE: z.enum(['true', 'false']).default('false'),
  EMAIL_USER: z.string().optional(),
  EMAIL_PASSWORD: z.string().optional(),
  EMAIL_FROM_NAME: z.string().default('PikPook'),
  SUPPORT_EMAIL: z.string().optional(),
  GMAIL_CLIENT_ID: z.string().optional(),
  GMAIL_CLIENT_SECRET: z.string().optional(),
  GMAIL_REFRESH_TOKEN: z.string().optional(),

  RATE_LIMIT_GENERAL_WINDOW_MS: z.string().default(String(15 * 60 * 1000)),
  RATE_LIMIT_GENERAL_MAX:       z.string().default('2000'),
  RATE_LIMIT_AUTH_WINDOW_MS:    z.string().default(String(15 * 60 * 1000)),
  RATE_LIMIT_AUTH_MAX:          z.string().default('20'),
  RATE_LIMIT_GENERATION_WINDOW_MS: z.string().default(String(60 * 1000)),
  RATE_LIMIT_GENERATION_MAX:       z.string().default('60'),
}).superRefine((data, ctx) => {
  if (data.QUEUE_DRIVER === 'redis' && !data.REDIS_URL) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['REDIS_URL'],
      message: 'REDIS_URL is required when QUEUE_DRIVER=redis',
    });
  }
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:');
  for (const issue of parsed.error.issues) {
    console.error(`  ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

const env = parsed.data;

export const config = {
  port: parseInt(env.PORT, 10),
  nodeEnv: env.NODE_ENV,
  isProduction: env.NODE_ENV === 'production',
  isDevelopment: env.NODE_ENV === 'development',
  isTest: env.NODE_ENV === 'test',

  dbProvider: env.DB_PROVIDER,
  mongodbUri: env.MONGODB_URI,
  queueDriver: env.QUEUE_DRIVER,
  redisUrl: env.REDIS_URL ?? '',

  postgres: {
    url: env.POSTGRES_URL,
    host: env.POSTGRES_HOST,
    port: parseInt(env.POSTGRES_PORT, 10),
    user: env.POSTGRES_USER,
    password: env.POSTGRES_PASSWORD,
    database: env.POSTGRES_DB,
    ssl: env.POSTGRES_SSL === 'true',
    cloudSqlConnectionName: env.CLOUD_SQL_CONNECTION_NAME,
    webhookSecret: env.POSTGRES_WEBHOOK_SECRET,
  },

  jwtSecret: env.JWT_SECRET,
  jwtExpiresIn: env.JWT_EXPIRES_IN,
  accessTokenExpiresIn: env.ACCESS_TOKEN_EXPIRES_IN,
  refreshTokenExpiresIn: env.REFRESH_TOKEN_EXPIRES_IN,

  imageProvider: env.IMAGE_PROVIDER,
  openaiApiKey: env.OPENAI_API_KEY,
  stabilityApiKey: env.STABILITY_API_KEY,
  replicateApiToken: env.REPLICATE_API_TOKEN,
  runwayApiKey: env.RUNWAY_API_KEY,
  klingApiKey: env.KLING_API_KEY,
  grokaiApiKey: env.GROKAI_API_KEY,
  googleAiApiKey: env.GOOGLE_AI_API_KEY,
  googleVideoApiKey: env.GOOGLE_VIDEO_API_KEY,
  elevenlabsApiKey: env.ELEVENLABS_API_KEY,
  googleTtsApiKey: env.GOOGLE_TTS_API_KEY,

  llmProvider: env.LLM_PROVIDER,
  anthropicApiKey: env.ANTHROPIC_API_KEY,

  paymentProvider: env.PAYMENT_PROVIDER,
  stripeSecretKey: env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
  razorpayKeyId: env.RAZORPAY_KEY_ID,
  razorpayKeySecret: env.RAZORPAY_KEY_SECRET,

  cashfree: {
    appId: env.CASHFREE_APP_ID,
    secretKey: env.CASHFREE_SECRET_KEY,
    webhookSecret: env.CASHFREE_WEBHOOK_SECRET,
    sandboxMode: env.CASHFREE_SANDBOX_MODE === 'true',
  },

  awsRegion: env.AWS_REGION,
  awsAccessKeyId: env.AWS_ACCESS_KEY_ID,
  awsSecretAccessKey: env.AWS_SECRET_ACCESS_KEY,
  s3BucketName: env.S3_BUCKET_NAME,

  tokensPerUsd: parseInt(env.TOKENS_PER_USD, 10),
  minRechargeUsd: parseFloat(env.MIN_RECHARGE_USD),

  frontendUrl: env.FRONTEND_URL,
  backendUrl: env.BACKEND_URL,
  corsUrls: (env.CORS_URL ?? env.FRONTEND_URL)
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean),

  email: {
    strategy: env.EMAIL_STRATEGY,
    host: env.EMAIL_HOST,
    port: parseInt(env.EMAIL_PORT, 10),
    secure: env.EMAIL_SECURE === 'true',
    user: env.EMAIL_USER,
    password: env.EMAIL_PASSWORD,
    fromName: env.EMAIL_FROM_NAME,
    supportEmail: env.SUPPORT_EMAIL || env.EMAIL_USER,
    gmailClientId: env.GMAIL_CLIENT_ID,
    gmailClientSecret: env.GMAIL_CLIENT_SECRET,
    gmailRefreshToken: env.GMAIL_REFRESH_TOKEN,
  },

  rateLimit: {
    general:    { windowMs: parseInt(env.RATE_LIMIT_GENERAL_WINDOW_MS, 10),    max: parseInt(env.RATE_LIMIT_GENERAL_MAX, 10) },
    auth:       { windowMs: parseInt(env.RATE_LIMIT_AUTH_WINDOW_MS, 10),       max: parseInt(env.RATE_LIMIT_AUTH_MAX, 10) },
    generation: { windowMs: parseInt(env.RATE_LIMIT_GENERATION_WINDOW_MS, 10), max: parseInt(env.RATE_LIMIT_GENERATION_MAX, 10) },
  },
} as const;

export type Config = typeof config;

export default config;
