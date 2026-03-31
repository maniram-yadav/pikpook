# AI Image Generator — Complete Project Blueprint
> A production-grade, modular, scalable web application for AI-powered image generation.  
> Backend: TypeScript + Express | Frontend: Next.js 15 + React | Patterns: Strategy, Factory, Observer, Repository, Adapter

---

## TABLE OF CONTENTS
1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Folder Structure](#3-folder-structure)
4. [System Architecture](#4-system-architecture)
5. [Design Patterns Used](#5-design-patterns-used)
6. [Backend — Full Spec](#6-backend--full-spec)
7. [Frontend — Full Spec](#7-frontend--full-spec)
8. [Database Schema](#8-database-schema)
9. [API Contract](#9-api-contract)
10. [Token & Billing System](#10-token--billing-system)
11. [Image Generation Pipeline](#11-image-generation-pipeline)
12. [Prompt Enhancement & Story Mode](#12-prompt-enhancement--story-mode)
13. [Image-to-Image Style Converter](#13-image-to-image-style-converter)
14. [Auth System](#14-auth-system)
15. [Payment System](#15-payment-system)
16. [Logging Strategy](#16-logging-strategy)
17. [Environment Configuration](#17-environment-configuration)
18. [Code Generation Instructions](#18-code-generation-instructions)

---

## 1. PROJECT OVERVIEW

### What This App Does
An AI Image Generator SaaS with a token-based credit economy. Users register, top up their wallet with real money (via a configurable payment provider), and spend tokens to generate images using configurable AI models (DALL-E 3, Stable Diffusion, Replicate, etc.). The app supports:

- **Text-to-image** with configurable size, resolution, style, format, aspect ratio, and model
- **Parallel generation** — multiple images generated simultaneously via a job queue
- **Prompt enhancement** — user-written prompts improved by an LLM before being sent to the image model
- **Story mode** — user pastes a story, AI generates scene-by-scene descriptive prompts, user selects which scenes to render
- **Image-to-image style transfer** — upload a reference image, select a style, get a stylized output
- **Wallet / token economy** — recharge tokens via payment, deduct on generation, view balance and history
- **User authentication** — email/password + optional OAuth
- **Admin panel** — manage pricing, model configs, users

---

## 2. TECH STACK

### Backend
| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 20 LTS |
| Language | TypeScript 5.x (strict mode) |
| Framework | Express 4.x |
| Database | MongoDB 7 via Mongoose 8 |
| Cache / Queue broker | Redis 7 |
| Job Queue | BullMQ |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| File storage | AWS S3 / Cloudflare R2 (via @aws-sdk/client-s3) |
| Logging | Winston + winston-daily-rotate-file |
| Validation | Zod |
| HTTP client | Axios |
| Testing | Jest + supertest |
| Containerisation | Docker + docker-compose |

### Frontend
| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript 5.x |
| UI library | React 19 |
| Styling | Tailwind CSS 4 |
| State | Zustand |
| Data fetching | TanStack Query (React Query) |
| Forms | React Hook Form + Zod |
| Realtime | native SSE (EventSource) for job progress |
| Auth | next-auth v5 |
| Image preview | React Dropzone + browser-image-compression |
| Animations | Framer Motion |
| Icons | Lucide React |

---

## 3. FOLDER STRUCTURE

### Backend (`/backend`)
```
backend/
├── src/
│   ├── index.ts                        # Entry point — boots Express app
│   ├── app.ts                          # App factory — registers middleware + routes
│   ├── config/
│   │   ├── index.ts                    # Loads and validates all env vars via Zod
│   │   ├── database.ts                 # MongoDB connection
│   │   ├── redis.ts                    # Redis client singleton
│   │   └── logger.ts                   # Winston logger factory
│   ├── types/
│   │   ├── express.d.ts                # Augments Express Request (adds req.user)
│   │   ├── image.types.ts              # ImageGenerationRequest, ImageJob, ImageResult
│   │   ├── user.types.ts               # User, AuthPayload
│   │   ├── payment.types.ts            # PaymentIntent, RechargeRequest
│   │   └── prompt.types.ts             # StoryScene, PromptEnhanceRequest
│   ├── models/
│   │   ├── User.model.ts               # Mongoose: users collection
│   │   ├── ImageJob.model.ts           # Mongoose: image_jobs collection
│   │   ├── Transaction.model.ts        # Mongoose: transactions collection
│   │   ├── Story.model.ts              # Mongoose: stories collection
│   │   └── ModelConfig.model.ts        # Mongoose: model_configs collection
│   ├── repositories/                   # Repository Pattern — all DB access here
│   │   ├── base.repository.ts          # Generic CRUD interface + implementation
│   │   ├── user.repository.ts
│   │   ├── imageJob.repository.ts
│   │   ├── transaction.repository.ts
│   │   └── story.repository.ts
│   ├── providers/                      # Strategy Pattern — swappable integrations
│   │   ├── image/
│   │   │   ├── IImageProvider.ts       # Interface: generateImage(req) → ImageResult
│   │   │   ├── openai.provider.ts      # DALL-E 3 implementation
│   │   │   ├── stability.provider.ts   # Stability AI implementation
│   │   │   ├── replicate.provider.ts   # Replicate.com implementation
│   │   │   └── ImageProviderFactory.ts # Factory: returns correct provider by config
│   │   ├── llm/
│   │   │   ├── ILLMProvider.ts         # Interface: complete(prompt) → string
│   │   │   ├── openai-llm.provider.ts  # GPT-4o implementation
│   │   │   ├── anthropic.provider.ts   # Claude implementation
│   │   │   └── LLMProviderFactory.ts   # Factory: returns provider by env config
│   │   └── payment/
│   │       ├── IPaymentProvider.ts     # Interface: createIntent, verify, refund
│   │       ├── stripe.provider.ts      # Stripe implementation
│   │       ├── razorpay.provider.ts    # Razorpay implementation
│   │       └── PaymentProviderFactory.ts # Factory: returns provider by env config
│   ├── services/                       # Business logic layer
│   │   ├── auth.service.ts             # register, login, refresh, logout
│   │   ├── image.service.ts            # enqueueJob, getJobStatus, getHistory
│   │   ├── generation.service.ts       # buildGenerationParams, callProvider, saveResult
│   │   ├── prompt.service.ts           # enhancePrompt, parseStory, generateScenePrompts
│   │   ├── token.service.ts            # getBalance, deduct, credit, validateSufficientBalance
│   │   ├── payment.service.ts          # initiateRecharge, handleWebhook, confirmPayment
│   │   ├── story.service.ts            # createStory, getScenes, generateAllScenePrompts
│   │   └── storage.service.ts          # uploadToS3, getSignedUrl, deleteObject
│   ├── controllers/                    # HTTP layer — thin, delegates to services
│   │   ├── auth.controller.ts
│   │   ├── image.controller.ts
│   │   ├── prompt.controller.ts
│   │   ├── story.controller.ts
│   │   ├── wallet.controller.ts
│   │   └── payment.controller.ts
│   ├── routes/
│   │   ├── index.ts                    # Mounts all route modules
│   │   ├── auth.routes.ts
│   │   ├── image.routes.ts
│   │   ├── prompt.routes.ts
│   │   ├── story.routes.ts
│   │   ├── wallet.routes.ts
│   │   └── payment.routes.ts
│   ├── middleware/
│   │   ├── authenticate.ts             # JWT verify → attach req.user
│   │   ├── authorize.ts                # Role check (user | admin)
│   │   ├── validate.ts                 # Zod schema validator factory
│   │   ├── rateLimiter.ts              # express-rate-limit configs
│   │   ├── errorHandler.ts             # Global error handler + AppError class
│   │   └── requestLogger.ts            # Logs method, path, status, duration
│   ├── queue/
│   │   ├── imageQueue.ts               # BullMQ queue definition + producer helpers
│   │   └── imageWorker.ts              # BullMQ worker — processes generation jobs
│   ├── patterns/
│   │   ├── observer/
│   │   │   ├── EventEmitter.ts         # Node EventEmitter wrapper
│   │   │   └── JobEventEmitter.ts      # Emits job:progress, job:done, job:failed
│   │   └── strategy/
│   │       └── ImageGenerationStrategy.ts  # Wraps provider behind strategy interface
│   └── utils/
│       ├── asyncHandler.ts             # Wraps async route handlers, catches errors
│       ├── tokenCost.ts                # Calculates token cost from image params
│       ├── imageHelpers.ts             # Resize, format, compress with Sharp
│       └── pagination.ts              # Cursor-based pagination helpers
├── tests/
│   ├── auth.test.ts
│   ├── image.test.ts
│   └── wallet.test.ts
├── Dockerfile
├── docker-compose.yml
├── tsconfig.json
├── .env.example
└── package.json
```

### Frontend (`/frontend`)
```
frontend/
├── src/
│   ├── app/                            # Next.js App Router pages
│   │   ├── layout.tsx                  # Root layout (providers, fonts, nav)
│   │   ├── page.tsx                    # Landing page
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── layout.tsx              # Auth layout (centered card)
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx              # Dashboard layout (sidebar + topbar)
│   │   │   ├── dashboard/page.tsx      # Overview: recent images, balance, quick generate
│   │   │   ├── generate/page.tsx       # Main text-to-image generator
│   │   │   ├── story/page.tsx          # Story mode (multi-scene prompts)
│   │   │   ├── gallery/page.tsx        # User's image history grid
│   │   │   ├── style-transfer/page.tsx # Image-to-image style converter
│   │   │   ├── wallet/page.tsx         # Balance, top-up, transaction history
│   │   │   └── settings/page.tsx       # Profile, preferences, API keys
│   │   └── api/                        # Next.js API routes (proxies + auth)
│   │       ├── auth/[...nextauth]/route.ts
│   │       └── proxy/[...path]/route.ts # Optional proxy to backend
│   ├── components/
│   │   ├── ui/                         # Primitive components
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Slider.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Spinner.tsx
│   │   │   ├── Toast.tsx
│   │   │   └── ProgressBar.tsx
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Topbar.tsx
│   │   │   └── PageWrapper.tsx
│   │   ├── generation/
│   │   │   ├── GeneratorForm.tsx       # Main form: prompt, model, size, style, etc.
│   │   │   ├── PromptInput.tsx         # Textarea with "Enhance" button
│   │   │   ├── ModelSelector.tsx       # Dropdown: DALL-E, Stability, etc.
│   │   │   ├── StylePicker.tsx         # Grid of style swatches
│   │   │   ├── SizeSelector.tsx        # Preset sizes + custom width/height
│   │   │   ├── AdvancedOptions.tsx     # Resolution, format, steps, CFG scale
│   │   │   ├── GenerationQueue.tsx     # Live list of in-flight jobs with progress bars
│   │   │   ├── ImageCard.tsx           # Result card with download, share, regenerate
│   │   │   └── ParallelGrid.tsx        # Grid showing multiple parallel results
│   │   ├── story/
│   │   │   ├── StoryInput.tsx          # Textarea for story text
│   │   │   ├── SceneList.tsx           # List of extracted scenes with prompts
│   │   │   ├── SceneCard.tsx           # Single scene: prompt text + generate button
│   │   │   └── StoryGallery.tsx        # All generated images for a story
│   │   ├── style-transfer/
│   │   │   ├── ImageUploader.tsx       # Drag-and-drop or file picker
│   │   │   ├── StyleGrid.tsx           # Predefined style thumbnails
│   │   │   └── CompareSlider.tsx       # Before/after slider for original vs styled
│   │   ├── wallet/
│   │   │   ├── BalanceCard.tsx         # Current token balance
│   │   │   ├── RechargeModal.tsx       # Select package → payment form
│   │   │   ├── TransactionTable.tsx    # History with filters
│   │   │   └── TokenCostInfo.tsx       # Table: model × size → token cost
│   │   └── auth/
│   │       ├── LoginForm.tsx
│   │       ├── RegisterForm.tsx
│   │       └── OAuthButtons.tsx
│   ├── hooks/
│   │   ├── useGenerationJob.ts         # Polls / SSE-listens to a job until done
│   │   ├── useParallelJobs.ts          # Manages array of parallel job states
│   │   ├── useWallet.ts                # Fetches balance, exposes recharge fn
│   │   ├── usePromptEnhance.ts         # Calls enhance endpoint, handles loading
│   │   ├── useStory.ts                 # Parse story, get scenes, trigger generation
│   │   └── useImageHistory.ts          # Paginated gallery query
│   ├── lib/
│   │   ├── apiClient.ts                # Axios instance with auth interceptors
│   │   ├── queryClient.ts              # TanStack Query client config
│   │   └── validators/
│   │       ├── generation.schema.ts    # Zod schema for generator form
│   │       ├── auth.schema.ts
│   │       └── story.schema.ts
│   ├── store/
│   │   ├── generationStore.ts          # Zustand: active jobs, results
│   │   ├── walletStore.ts              # Zustand: balance, optimistic deductions
│   │   └── uiStore.ts                  # Zustand: sidebar open, theme, modals
│   ├── providers/
│   │   ├── QueryProvider.tsx           # TanStack Query wrapper
│   │   ├── AuthProvider.tsx            # next-auth SessionProvider
│   │   └── ToastProvider.tsx
│   ├── types/
│   │   ├── api.types.ts                # Mirror backend response shapes
│   │   ├── generation.types.ts
│   │   └── wallet.types.ts
│   └── utils/
│       ├── formatTokens.ts             # "1,234 tokens" formatting
│       ├── imageSize.ts                # Pixel math helpers
│       └── cn.ts                       # clsx + tailwind-merge
├── public/
│   └── styles.svg                      # Static style reference images
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── .env.local.example
└── package.json
```

---

## 4. SYSTEM ARCHITECTURE

### Request Flow — Text-to-Image Generation
```
User fills GeneratorForm
  → POST /api/image/generate (JWT in Authorization header)
    → authenticate middleware (verify JWT, load req.user)
    → validate middleware (Zod: prompt, model, size, style, count, format)
    → image.controller.ts
      → token.service.ts — validateSufficientBalance(userId, estimatedCost)
        → if insufficient: 402 Payment Required
      → token.service.ts — deduct(userId, estimatedCost)  [optimistic deduction]
      → image.service.ts — enqueueJob(userId, params)
        → imageQueue.add(jobData)   [BullMQ job]
        → return { jobId, estimatedCost }
    → 202 Accepted { jobId }

[BullMQ Worker picks up job]
  → imageWorker.ts
    → ImageProviderFactory.getProvider(model)   [Strategy/Factory]
    → provider.generateImage(params)
      → external API call (OpenAI / Stability / Replicate)
    → storage.service.ts — uploadToS3(imageBuffer, filename)
    → imageJob.repository.ts — updateJobResult(jobId, imageUrl, status: 'done')
    → JobEventEmitter.emit('job:done', { jobId, imageUrl })

[Frontend polling / SSE]
  → GET /api/image/jobs/:jobId/status
    → returns { status, progress, imageUrl? }
  → on status == 'done': display image, confirm token deduction
```

### Parallel Generation Flow
```
User sets count = 4 in GeneratorForm
  → POST /api/image/generate  { ...params, count: 4 }
    → 4 × enqueueJob() calls in Promise.all → 4 jobIds returned
    → 202 { jobIds: [id1, id2, id3, id4] }

Frontend — useParallelJobs hook
  → 4 concurrent SSE connections (or poll intervals), one per jobId
  → ParallelGrid.tsx renders 4 image card slots
  → Each slot independently updates as its job resolves
```

---

## 5. DESIGN PATTERNS USED

### Strategy Pattern — Provider Switching
**Where:** `providers/image/`, `providers/llm/`, `providers/payment/`  
**Why:** Swap image model, LLM, or payment processor without changing business logic.

```typescript
// IImageProvider.ts
export interface IImageProvider {
  readonly name: string;
  generateImage(request: ImageGenerationRequest): Promise<ImageResult>;
  supportedSizes(): string[];
  supportedStyles(): string[];
}

// openai.provider.ts implements IImageProvider
// stability.provider.ts implements IImageProvider

// ImageProviderFactory.ts
export class ImageProviderFactory {
  private static providers: Map<string, IImageProvider> = new Map();

  static register(name: string, provider: IImageProvider): void {
    this.providers.set(name, provider);
  }

  static getProvider(name: string): IImageProvider {
    const provider = this.providers.get(name);
    if (!provider) throw new AppError(`Unknown image provider: ${name}`, 400);
    return provider;
  }
}

// At startup in app.ts:
ImageProviderFactory.register('openai', new OpenAIImageProvider(config.openai));
ImageProviderFactory.register('stability', new StabilityProvider(config.stability));
ImageProviderFactory.register('replicate', new ReplicateProvider(config.replicate));
```

### Factory Pattern — Provider Instantiation
**Where:** `ImageProviderFactory`, `LLMProviderFactory`, `PaymentProviderFactory`  
**Why:** Centralised creation, easy to add new providers without touching routing or service code.

### Repository Pattern — Data Access
**Where:** All `*.repository.ts` files  
**Why:** Services never call Mongoose directly. Repositories are the only DB-touching layer.

```typescript
// base.repository.ts
export abstract class BaseRepository<T extends Document> {
  constructor(protected model: Model<T>) {}

  async findById(id: string): Promise<T | null> { ... }
  async findAll(filter: FilterQuery<T>, options: PaginationOptions): Promise<PaginatedResult<T>> { ... }
  async create(data: Partial<T>): Promise<T> { ... }
  async updateById(id: string, update: UpdateQuery<T>): Promise<T | null> { ... }
  async deleteById(id: string): Promise<boolean> { ... }
}
```

### Observer Pattern — Job Progress Events
**Where:** `patterns/observer/JobEventEmitter.ts`  
**Why:** Decouple the BullMQ worker from the SSE/websocket layer. Worker emits events; SSE handler subscribes.

```typescript
// JobEventEmitter.ts
export class JobEventEmitter extends EventEmitter {
  emitProgress(jobId: string, progress: number): void {
    this.emit(`job:${jobId}:progress`, progress);
  }
  emitDone(jobId: string, result: ImageResult): void {
    this.emit(`job:${jobId}:done`, result);
  }
  emitFailed(jobId: string, error: string): void {
    this.emit(`job:${jobId}:failed`, error);
  }
}
export const jobEvents = new JobEventEmitter();

// SSE route handler subscribes:
jobEvents.on(`job:${jobId}:done`, (result) => {
  res.write(`data: ${JSON.stringify({ status: 'done', ...result })}\n\n`);
  res.end();
});
```

### Adapter Pattern — LLM Prompt Service
**Where:** `services/prompt.service.ts` + `providers/llm/`  
**Why:** LLM APIs all have different request/response shapes. Adapters normalise them.

### Middleware Chain — Express
**Where:** `middleware/`  
**Why:** Cross-cutting concerns (auth, validation, logging, errors) stay out of business logic.

---

## 6. BACKEND — FULL SPEC

### 6.1 Config (`config/index.ts`)
Validates ALL environment variables at startup using Zod. App refuses to start if any required variable is missing. Exposes a typed `config` object used everywhere else.

```typescript
const configSchema = z.object({
  PORT: z.string().default('4000'),
  NODE_ENV: z.enum(['development', 'production', 'test']),
  MONGODB_URI: z.string().url(),
  REDIS_URL: z.string(),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('7d'),
  // Image providers
  IMAGE_PROVIDER: z.enum(['openai', 'stability', 'replicate']).default('openai'),
  OPENAI_API_KEY: z.string().optional(),
  STABILITY_API_KEY: z.string().optional(),
  REPLICATE_API_TOKEN: z.string().optional(),
  // LLM provider
  LLM_PROVIDER: z.enum(['openai', 'anthropic', 'gemini']).default('openai'),
  ANTHROPIC_API_KEY: z.string().optional(),
  // Payment
  PAYMENT_PROVIDER: z.enum(['stripe', 'razorpay']).default('stripe'),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  // Storage
  AWS_REGION: z.string().default('us-east-1'),
  AWS_ACCESS_KEY_ID: z.string(),
  AWS_SECRET_ACCESS_KEY: z.string(),
  S3_BUCKET_NAME: z.string(),
  // Token pricing
  TOKENS_PER_USD: z.string().default('1000'),
  MIN_RECHARGE_USD: z.string().default('5'),
});
```

### 6.2 Auth Service (`services/auth.service.ts`)
- **register(email, password, name)** — hash password with bcrypt (rounds=12), create User, return tokens
- **login(email, password)** — verify password, issue accessToken (15m) + refreshToken (7d stored in DB)
- **refreshTokens(refreshToken)** — validate refresh token from DB, rotate tokens
- **logout(userId)** — invalidate refresh token in DB
- **forgotPassword(email)** — generate reset token, send email
- **resetPassword(token, newPassword)** — verify token, update password

JWT payload: `{ sub: userId, email, role: 'user'|'admin', iat, exp }`

### 6.3 Image Service (`services/image.service.ts`)
```typescript
// Enqueue a generation job (or multiple for parallel)
async enqueueJob(userId: string, params: ImageGenerationRequest): Promise<EnqueueResult>

// Get job status and result
async getJobStatus(jobId: string, userId: string): Promise<JobStatus>

// Retrieve user's generation history (paginated)
async getUserHistory(userId: string, options: PaginationOptions): Promise<PaginatedResult<ImageJob>>

// Cancel a pending job
async cancelJob(jobId: string, userId: string): Promise<void>
```

### 6.4 Generation Service (`services/generation.service.ts`)
Called by the BullMQ worker, not by HTTP controllers.

```typescript
async processJob(job: Job<ImageJobData>): Promise<ImageResult> {
  const logger = createLogger('GenerationService');
  logger.info('Processing image job', { jobId: job.id, userId: job.data.userId });

  try {
    // 1. Get the configured provider
    const provider = ImageProviderFactory.getProvider(job.data.model);

    // 2. Build generation params
    const params = this.buildParams(job.data);

    // 3. Report progress
    await job.updateProgress(10);
    jobEvents.emitProgress(job.id, 10);

    // 4. Call provider
    const rawResult = await provider.generateImage(params);
    await job.updateProgress(70);
    jobEvents.emitProgress(job.id, 70);

    // 5. Post-process (resize, convert format) via Sharp
    const processed = await imageHelpers.processOutput(rawResult.buffer, job.data.outputFormat);

    // 6. Upload to S3
    const imageUrl = await storageService.uploadToS3(processed, `${job.id}.${job.data.outputFormat}`);
    await job.updateProgress(90);

    // 7. Persist result
    await imageJobRepository.updateJobResult(job.id, { imageUrl, status: 'done', completedAt: new Date() });

    // 8. Confirm token deduction (was optimistic)
    await tokenService.confirmDeduction(job.data.userId, job.data.tokenCost);

    await job.updateProgress(100);
    jobEvents.emitDone(job.id, { imageUrl });

    logger.info('Job completed', { jobId: job.id, imageUrl });
    return { imageUrl };

  } catch (error) {
    logger.error('Job failed', { jobId: job.id, error });
    // Refund tokens
    await tokenService.refund(job.data.userId, job.data.tokenCost);
    await imageJobRepository.updateJobResult(job.id, { status: 'failed', error: error.message });
    jobEvents.emitFailed(job.id, error.message);
    throw error;
  }
}
```

### 6.5 Prompt Service (`services/prompt.service.ts`)
```typescript
// Enhance a user's prompt using LLM
async enhancePrompt(rawPrompt: string, style?: string, model?: string): Promise<string> {
  const llm = LLMProviderFactory.getProvider(config.llmProvider);
  const systemPrompt = `You are an expert image prompt engineer. 
    Enhance the user's prompt to be more descriptive, visually specific, and suitable for AI image generation.
    Include: lighting, composition, style details, color palette, mood, and technical quality terms.
    Keep the core intent. Return ONLY the enhanced prompt, no explanation.`;
  return llm.complete(systemPrompt, rawPrompt);
}

// Parse a story into scenes and generate descriptive prompts for each scene
async generateStoryScenes(storyText: string): Promise<StoryScene[]> {
  const llm = LLMProviderFactory.getProvider(config.llmProvider);
  const systemPrompt = `You are a visual storytelling expert.
    Read the story and identify 5-10 distinct visual scenes worth illustrating.
    For each scene return JSON: { sceneNumber, title, description, imagePrompt }.
    imagePrompt should be a detailed, visual AI image generation prompt for that scene.
    Return a JSON array only, no markdown.`;
  
  const raw = await llm.complete(systemPrompt, storyText);
  return JSON.parse(raw) as StoryScene[];
}
```

### 6.6 Token Service (`services/token.service.ts`)
```typescript
async getBalance(userId: string): Promise<number>
async validateSufficientBalance(userId: string, required: number): Promise<void>  // throws if insufficient
async deduct(userId: string, amount: number, jobId: string): Promise<void>  // optimistic
async confirmDeduction(userId: string, amount: number): Promise<void>  // job succeeded
async refund(userId: string, amount: number): Promise<void>  // job failed
async credit(userId: string, amount: number, transactionId: string): Promise<void>  // top-up
async getTransactionHistory(userId: string, options: PaginationOptions): Promise<PaginatedResult<Transaction>>
```

Token deduction is **optimistic** — tokens are reserved when the job is enqueued. They are confirmed on success or refunded on failure. This prevents double-spending across parallel jobs.

### 6.7 Payment Service (`services/payment.service.ts`)
```typescript
// User selects a top-up package → backend creates payment intent
async initiateRecharge(userId: string, packageId: string): Promise<PaymentIntent>

// Payment provider calls this webhook on payment success/failure
async handleWebhook(provider: string, payload: unknown, signature: string): Promise<void>

// On successful payment → credit tokens to user
private async onPaymentSuccess(userId: string, amountUsd: number): Promise<void> {
  const tokens = amountUsd * config.tokensPerUsd;
  await tokenService.credit(userId, tokens, paymentId);
  await transactionRepository.create({ userId, type: 'credit', tokens, amountUsd });
}
```

### 6.8 Error Handling
```typescript
// middleware/errorHandler.ts
export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number,
    public code?: string,
    public details?: unknown
  ) { super(message); }
}

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  const logger = req.app.locals.logger;
  
  if (err instanceof AppError) {
    logger.warn('Client error', { statusCode: err.statusCode, message: err.message, path: req.path });
    return res.status(err.statusCode).json({
      success: false,
      error: { code: err.code ?? 'ERROR', message: err.message, details: err.details }
    });
  }

  logger.error('Unhandled error', { error: err, path: req.path, userId: req.user?.id });
  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } });
};
```

---

## 7. FRONTEND — FULL SPEC

### 7.1 Page: `/generate` — Main Generator

**Components rendered:**
1. `PromptInput` — large textarea + "✨ Enhance" button
   - On click "Enhance": calls `POST /api/prompt/enhance`, shows spinner, replaces prompt text
2. `ModelSelector` — dropdown of available models loaded from `GET /api/config/models`
3. `StylePicker` — horizontal scrollable grid of style thumbnails (cinematic, anime, photorealistic, oil painting, watercolor, digital art, sketch, 3D render, pixel art, etc.)
4. `SizeSelector` — preset buttons (Square 1:1, Portrait 2:3, Landscape 3:2, Widescreen 16:9) + custom inputs
5. `AdvancedOptions` (collapsible):
   - Resolution: 512, 768, 1024, 2048 px
   - Format: PNG, JPEG, WebP
   - Steps: slider 20–100
   - CFG Scale: slider 1–20
   - Seed: optional number input
   - Number of images: 1–8 (triggers parallel generation)
6. `TokenCostEstimate` — live badge showing "Est. cost: 45 tokens" (recalculates on param change)
7. Generate button — disabled if no prompt or insufficient balance
8. `GenerationQueue` — SSE-fed list below the form showing all active/completed jobs
9. `ParallelGrid` — grid of `ImageCard` components, each independently updating

**State management:**
```typescript
// generationStore.ts (Zustand)
interface GenerationStore {
  jobs: GenerationJob[];
  results: GenerationResult[];
  addJob: (job: GenerationJob) => void;
  updateJob: (jobId: string, update: Partial<GenerationJob>) => void;
  setResult: (jobId: string, result: GenerationResult) => void;
}
```

### 7.2 Page: `/story` — Story Mode

**Flow:**
1. `StoryInput` — large textarea for the story (up to 10,000 chars)
2. User clicks "Analyse Story" → `POST /api/story/analyse`
3. Backend LLM returns array of `StoryScene[]`
4. `SceneList` renders `SceneCard` for each scene
5. Each `SceneCard` shows:
   - Scene number + title
   - LLM-generated descriptive prompt (editable)
   - "Generate Image" button → triggers individual image generation
   - Progress indicator while generating
   - Result image once done
6. "Generate All Scenes" button at top → triggers all scenes in parallel
7. `StoryGallery` at bottom shows all completed scene images in order

### 7.3 Page: `/style-transfer` — Image-to-Image

**Flow:**
1. `ImageUploader` — drag-and-drop zone or file picker, previews uploaded image
2. `StyleGrid` — grid of predefined style thumbnails (user selects one OR enters custom style description)
3. Advanced options: strength slider (0.1–1.0 controls how much original is preserved), prompt input to guide the output
4. Token cost estimate badge
5. Generate button → `POST /api/image/style-transfer` with image as multipart form + params
6. `CompareSlider` — horizontal drag slider showing original vs styled side-by-side after generation

### 7.4 Page: `/wallet` — Wallet & Billing

**Sections:**
1. `BalanceCard` — large current token balance, equivalent USD value
2. "Top Up" button → `RechargeModal`
3. `RechargeModal`:
   - Package selection grid: $5 = 5,000 tokens, $10 = 11,000 tokens, $25 = 30,000 tokens, $50 = 65,000 tokens
   - Selected payment provider's embedded checkout (Stripe Elements or Razorpay)
   - On success: close modal, update balance (react-query invalidation)
4. `TokenCostInfo` — accordion table showing token cost per model × size combination
5. `TransactionTable` — sortable/filterable table: date, type (credit/deduction), amount, balance after, job ID link

### 7.5 SSE Integration (`hooks/useGenerationJob.ts`)
```typescript
export function useGenerationJob(jobId: string) {
  const [state, setState] = useState<JobState>({ status: 'queued', progress: 0 });
  const updateJob = useGenerationStore((s) => s.updateJob);

  useEffect(() => {
    if (!jobId) return;
    const es = new EventSource(`/api/image/jobs/${jobId}/stream`, {
      withCredentials: true,
    });

    es.onmessage = (event) => {
      const data = JSON.parse(event.data) as JobUpdate;
      setState(data);
      updateJob(jobId, data);
      if (data.status === 'done' || data.status === 'failed') {
        es.close();
      }
    };

    es.onerror = () => {
      setState((prev) => ({ ...prev, status: 'failed' }));
      es.close();
    };

    return () => es.close();
  }, [jobId]);

  return state;
}
```

---

## 8. DATABASE SCHEMA

### Collection: `users`
```typescript
{
  _id: ObjectId,
  email: string (unique, indexed),
  passwordHash: string,
  name: string,
  role: 'user' | 'admin',
  tokenBalance: number (default: 0),
  oauthProviders: [{ provider: string, providerId: string }],
  refreshToken: string | null,
  resetPasswordToken: string | null,
  resetPasswordExpires: Date | null,
  isActive: boolean (default: true),
  createdAt: Date,
  updatedAt: Date
}
```

### Collection: `image_jobs`
```typescript
{
  _id: ObjectId,
  userId: ObjectId (ref: users, indexed),
  status: 'queued' | 'processing' | 'done' | 'failed' | 'cancelled',
  jobType: 'text2image' | 'style-transfer',
  prompt: string,
  enhancedPrompt: string | null,
  model: string,
  style: string,
  width: number,
  height: number,
  format: 'png' | 'jpeg' | 'webp',
  steps: number,
  cfgScale: number,
  seed: number | null,
  imageUrl: string | null,
  referenceImageUrl: string | null,      // for style-transfer
  styleStrength: number | null,          // for style-transfer
  tokenCost: number,
  errorMessage: string | null,
  progress: number (0-100),
  bullJobId: string,
  storyId: ObjectId | null,              // if part of a story
  sceneIndex: number | null,
  createdAt: Date,
  completedAt: Date | null
}
```

### Collection: `transactions`
```typescript
{
  _id: ObjectId,
  userId: ObjectId (ref: users, indexed),
  type: 'credit' | 'deduction' | 'refund',
  tokens: number,
  amountUsd: number | null,              // only for credits
  paymentProvider: string | null,
  paymentId: string | null,              // provider's payment/intent ID
  imageJobId: ObjectId | null,           // for deductions
  balanceAfter: number,
  description: string,
  createdAt: Date
}
```

### Collection: `stories`
```typescript
{
  _id: ObjectId,
  userId: ObjectId (ref: users, indexed),
  title: string,
  rawText: string,
  scenes: [{
    sceneIndex: number,
    title: string,
    description: string,
    imagePrompt: string,
    imageJobId: ObjectId | null,
    imageUrl: string | null,
    status: 'pending' | 'generating' | 'done' | 'failed'
  }],
  createdAt: Date,
  updatedAt: Date
}
```

### Collection: `model_configs`
```typescript
{
  _id: ObjectId,
  name: string (e.g. 'openai/dall-e-3'),
  displayName: string,
  provider: 'openai' | 'stability' | 'replicate',
  isActive: boolean,
  supportedSizes: string[],
  supportedStyles: string[],
  supportedFormats: string[],
  tokenCostTable: [{  // token cost by resolution
    width: number,
    height: number,
    tokensPerImage: number
  }],
  defaultParams: Record<string, unknown>,
  createdAt: Date,
  updatedAt: Date
}
```

---

## 9. API CONTRACT

All responses follow:
```json
{ "success": true|false, "data": {}, "error": { "code": "", "message": "" }, "meta": {} }
```

### Auth Routes
| Method | Path | Auth | Body | Description |
|--------|------|------|------|-------------|
| POST | /api/auth/register | No | `{ email, password, name }` | Create account |
| POST | /api/auth/login | No | `{ email, password }` | Get tokens |
| POST | /api/auth/refresh | No | `{ refreshToken }` | Rotate tokens |
| POST | /api/auth/logout | Yes | — | Invalidate refresh token |
| POST | /api/auth/forgot-password | No | `{ email }` | Send reset email |
| POST | /api/auth/reset-password | No | `{ token, newPassword }` | Reset password |
| GET | /api/auth/me | Yes | — | Current user profile |

### Image Generation Routes
| Method | Path | Auth | Body / Params | Description |
|--------|------|------|------|-------------|
| POST | /api/image/generate | Yes | `{ prompt, model, style, width, height, format, steps, cfgScale, seed, count }` | Enqueue job(s) |
| GET | /api/image/jobs/:jobId | Yes | — | Get job status + result |
| GET | /api/image/jobs/:jobId/stream | Yes | — | SSE stream for job progress |
| GET | /api/image/history | Yes | `?page&limit&status&model` | Paginated image history |
| DELETE | /api/image/jobs/:jobId | Yes | — | Cancel queued job |
| POST | /api/image/style-transfer | Yes | multipart: `{ image, style, strength, prompt, model }` | Style transfer |

### Prompt Routes
| Method | Path | Auth | Body | Description |
|--------|------|------|------|-------------|
| POST | /api/prompt/enhance | Yes | `{ prompt, style?, targetModel? }` | LLM-enhanced prompt |
| POST | /api/story/analyse | Yes | `{ storyText, maxScenes? }` | Extract + prompt all scenes |
| GET | /api/story/:storyId | Yes | — | Get story + scenes |
| PATCH | /api/story/:storyId/scenes/:sceneIndex | Yes | `{ imagePrompt }` | Edit scene prompt |
| POST | /api/story/:storyId/scenes/:sceneIndex/generate | Yes | `{ model, style, ... }` | Generate scene image |

### Wallet Routes
| Method | Path | Auth | Body | Description |
|--------|------|------|------|-------------|
| GET | /api/wallet/balance | Yes | — | Current token balance |
| GET | /api/wallet/transactions | Yes | `?page&limit&type` | Transaction history |
| GET | /api/wallet/packages | No | — | Available recharge packages |
| POST | /api/wallet/recharge/initiate | Yes | `{ packageId }` | Create payment intent |
| POST | /api/wallet/recharge/verify | Yes | `{ paymentId, orderId?, signature? }` | Manual verify (Razorpay) |

### Payment Webhook Routes
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/webhooks/stripe | Stripe signature | Stripe payment events |
| POST | /api/webhooks/razorpay | HMAC signature | Razorpay payment events |

### Config Routes
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/config/models | No | List all active models + their params |
| GET | /api/config/styles | No | List all available styles |
| GET | /api/config/pricing | No | Token cost table |

---

## 10. TOKEN & BILLING SYSTEM

### Pricing Logic (`utils/tokenCost.ts`)
```typescript
export function calculateTokenCost(params: {
  model: string;
  width: number;
  height: number;
  steps: number;
  count: number;
}): number {
  // Base cost from model config (loaded from DB)
  const modelConfig = getModelConfig(params.model);
  const sizeEntry = modelConfig.tokenCostTable.find(
    (e) => e.width === params.width && e.height === params.height
  ) ?? modelConfig.tokenCostTable[0];

  let cost = sizeEntry.tokensPerImage;

  // Scale by steps (more steps = more compute)
  if (params.steps > 50) cost = Math.ceil(cost * 1.5);

  // Multiply by count
  cost = cost * params.count;

  return cost;
}
```

### Example Pricing Table (configurable in DB)
| Model | 512×512 | 1024×1024 | 2048×2048 |
|-------|---------|-----------|-----------|
| DALL-E 3 | 40 tokens | 80 tokens | 160 tokens |
| Stable Diffusion | 15 tokens | 30 tokens | 60 tokens |
| Replicate | 20 tokens | 40 tokens | 80 tokens |

### Recharge Packages (configurable in DB)
| Package | Price USD | Tokens | Bonus |
|---------|-----------|--------|-------|
| Starter | $5 | 5,000 | 0% |
| Creator | $10 | 11,000 | 10% |
| Pro | $25 | 30,000 | 20% |
| Studio | $50 | 65,000 | 30% |

---

## 11. IMAGE GENERATION PIPELINE

### BullMQ Worker (`queue/imageWorker.ts`)
```typescript
const worker = new Worker<ImageJobData>(
  'image-generation',
  async (job) => {
    const logger = createLogger('ImageWorker');
    logger.info('Worker picked up job', { jobId: job.id, attempt: job.attemptsMade + 1 });

    return generationService.processJob(job);
  },
  {
    connection: redisClient,
    concurrency: 10,            // 10 parallel generation jobs
    limiter: {
      max: 50,                  // max 50 jobs per 10 seconds (rate limit external APIs)
      duration: 10000,
    },
  }
);

worker.on('failed', async (job, error) => {
  logger.error('Worker job failed after all retries', { jobId: job?.id, error: error.message });
});
```

### Queue Config (`queue/imageQueue.ts`)
```typescript
export const imageQueue = new Queue<ImageJobData>('image-generation', {
  connection: redisClient,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: { age: 3600 * 24 },  // keep completed jobs 24h
    removeOnFail: { age: 3600 * 72 },       // keep failed jobs 72h
  },
});
```

---

## 12. PROMPT ENHANCEMENT & STORY MODE

### Prompt Enhancement System Prompt
```
You are an expert AI image prompt engineer specializing in maximizing visual quality.
Given a user's raw image idea, rewrite it as a detailed generation prompt.

Rules:
- Preserve the core subject and intent
- Add: lighting (golden hour, studio, dramatic), composition (rule of thirds, close-up), 
  style terms (hyperrealistic, cinematic, 8K), color palette, mood, and atmosphere
- Add technical quality tags: "highly detailed", "sharp focus", "professional photography" 
  only when they fit naturally
- Keep under 200 words
- Return ONLY the enhanced prompt with no explanation or preamble
```

### Story Scene Analysis System Prompt
```
You are a visual storytelling and film storyboard expert.
Read the story provided and identify the most visually compelling scenes to illustrate.

Instructions:
- Extract 5-10 key scenes (adjust based on story length)
- For each scene return a JSON object (no markdown, no explanations):
  {
    "sceneIndex": number (1-based),
    "title": "Short scene title (max 6 words)",
    "description": "What happens in this scene in plain language (2-3 sentences)",
    "imagePrompt": "Detailed AI image generation prompt for this scene, including visual style, lighting, mood, characters, setting, and composition (150-200 words)"
  }
- Return a JSON array of these objects ONLY
```

---

## 13. IMAGE-TO-IMAGE STYLE CONVERTER

### Frontend Flow
1. User uploads image via `ImageUploader` (max 10MB, JPEG/PNG/WebP)
2. Frontend compresses image to max 2MB client-side using `browser-image-compression`
3. User selects a style from `StyleGrid` OR types a custom style description
4. User sets `strength` slider (0.1 = barely changed, 1.0 = fully styled)
5. Optional: text prompt to guide the stylization
6. On submit: `POST /api/image/style-transfer` as `multipart/form-data`

### Backend Processing
```typescript
// image.controller.ts — style-transfer handler
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.post('/style-transfer', authenticate, upload.single('image'), async (req, res) => {
  const { style, strength, prompt, model } = req.body;
  const imageBuffer = req.file!.buffer;

  // Upload reference image to S3
  const refUrl = await storageService.uploadToS3(imageBuffer, `ref_${Date.now()}.jpg`);

  // Enqueue job with jobType: 'style-transfer'
  const { jobId } = await imageService.enqueueJob(req.user!.id, {
    jobType: 'style-transfer',
    referenceImageUrl: refUrl,
    style, strength: parseFloat(strength), prompt, model
  });

  res.status(202).json({ success: true, data: { jobId } });
});
```

### Provider Implementation (OpenAI example)
```typescript
// openai.provider.ts
async styleTransfer(params: StyleTransferParams): Promise<ImageResult> {
  // Download reference image
  const refBuffer = await this.downloadImage(params.referenceImageUrl);
  
  // Use OpenAI image edits or variations endpoint
  const response = await this.openai.images.edit({
    image: refBuffer,
    prompt: `${params.style} style: ${params.prompt ?? 'transform this image'}`,
    size: `${params.width}x${params.height}` as any,
    n: 1,
  });

  return { url: response.data[0].url! };
}
```

---

## 14. AUTH SYSTEM

### JWT Strategy
- **Access token:** 15-minute expiry, signed with `JWT_SECRET`, stored in memory (Zustand) on frontend
- **Refresh token:** 7-day expiry, stored in DB, sent via HttpOnly cookie
- **Rotation:** each refresh invalidates the old refresh token and issues a new pair
- **Frontend:** Axios interceptor catches 401, silently calls `/auth/refresh`, retries original request

### next-auth v5 Configuration (`app/api/auth/[...nextauth]/route.ts`)
```typescript
export const authConfig = {
  providers: [
    Credentials({
      authorize: async (credentials) => {
        const res = await apiClient.post('/auth/login', credentials);
        if (res.data.success) return res.data.data.user;
        return null;
      }
    }),
    Google({ ... }),  // optional OAuth
    GitHub({ ... }),  // optional OAuth
  ],
  callbacks: {
    jwt: async ({ token, user }) => {
      if (user) {
        token.accessToken = user.accessToken;
        token.refreshToken = user.refreshToken;
      }
      return token;
    },
    session: async ({ session, token }) => {
      session.accessToken = token.accessToken;
      return session;
    },
  },
};
```

---

## 15. PAYMENT SYSTEM

### Strategy Interface (`providers/payment/IPaymentProvider.ts`)
```typescript
export interface IPaymentProvider {
  readonly name: string;
  createPaymentIntent(params: CreateIntentParams): Promise<PaymentIntent>;
  verifyWebhook(payload: unknown, signature: string): Promise<WebhookEvent>;
  refund(paymentId: string, amount: number): Promise<void>;
}

export interface CreateIntentParams {
  amountUsd: number;
  userId: string;
  metadata: Record<string, string>;
}

export interface PaymentIntent {
  id: string;
  clientSecret?: string;      // Stripe
  orderId?: string;           // Razorpay
  keyId?: string;             // Razorpay
  amount: number;
  currency: string;
  provider: string;
}
```

### Adding a New Payment Provider
1. Create `providers/payment/newprovider.provider.ts` implementing `IPaymentProvider`
2. Add `'newprovider'` to the `PAYMENT_PROVIDER` enum in `config/index.ts`
3. Register in `PaymentProviderFactory`
4. Add `POST /api/webhooks/newprovider` route
5. Add env vars to `.env.example`

That's it — no other code changes needed.

---

## 16. LOGGING STRATEGY

### Winston Configuration (`config/logger.ts`)
```typescript
export const createLogger = (service: string) => winston.createLogger({
  level: config.nodeEnv === 'production' ? 'info' : 'debug',
  defaultMeta: { service, env: config.nodeEnv },
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    config.nodeEnv === 'production'
      ? winston.format.json()
      : winston.format.prettyPrint()
  ),
  transports: [
    new winston.transports.Console(),
    new DailyRotateFile({
      filename: 'logs/error-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxFiles: '30d',
    }),
    new DailyRotateFile({
      filename: 'logs/combined-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxFiles: '14d',
    }),
  ],
});
```

### What Gets Logged
| Event | Level | Fields |
|-------|-------|--------|
| Incoming request | info | method, path, userId, ip, userAgent |
| Auth success/fail | info/warn | email, ip, reason |
| Job enqueued | info | jobId, userId, model, params |
| Job started | info | jobId, attempt, workerId |
| Job progress | debug | jobId, progress% |
| Job completed | info | jobId, userId, duration, imageUrl |
| Job failed | error | jobId, userId, error, stack |
| Token deduction | info | userId, amount, balanceAfter |
| Payment initiated | info | userId, packageId, provider |
| Payment received | info | userId, amountUsd, tokens, paymentId |
| API error (4xx) | warn | statusCode, code, message, path |
| Unhandled error (5xx) | error | error, stack, path, userId |
| Provider error | error | provider, error, params |

---

## 17. ENVIRONMENT CONFIGURATION

### Backend `.env.example`
```ini
# App
NODE_ENV=development
PORT=4000

# Database
MONGODB_URI=mongodb://localhost:27017/ai-image-generator
REDIS_URL=redis://localhost:6379

# Auth
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_EXPIRES_IN=7d

# Image Provider (pick one: openai | stability | replicate)
IMAGE_PROVIDER=openai
OPENAI_API_KEY=sk-...
STABILITY_API_KEY=sk-...
REPLICATE_API_TOKEN=r8_...

# LLM Provider (pick one: openai | anthropic | gemini)
LLM_PROVIDER=openai
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_GEMINI_API_KEY=...

# Payment Provider (pick one: stripe | razorpay)
PAYMENT_PROVIDER=stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...

# Storage
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
S3_BUCKET_NAME=ai-image-generator-outputs

# Token Economy
TOKENS_PER_USD=1000
MIN_RECHARGE_USD=5
```

### Frontend `.env.local.example`
```ini
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-nextauth-secret

# Optional OAuth
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GITHUB_ID=...
GITHUB_SECRET=...

# Payment (public keys only)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_...
```

---

## 18. CODE GENERATION INSTRUCTIONS

Use these instructions verbatim when prompting an AI code generator for each module:

### Instruction Block A — Backend Foundation
```
Generate a TypeScript Express.js backend application with the following:
1. Strict TypeScript configuration (tsconfig.json with strict: true, target: ES2022)
2. Express app factory pattern in app.ts — registers helmet, cors, morgan, express.json middleware
3. Config module using Zod to validate all environment variables (see config schema in spec)
4. Winston logger with daily file rotation and JSON format in production
5. MongoDB connection with Mongoose, retry logic on failure
6. Redis client singleton
7. Global async error handler (asyncHandler wrapper)
8. AppError class extending Error with statusCode and code
9. Global error handler Express middleware
10. Request logger middleware logging method, path, status, duration, userId
```

### Instruction Block B — Auth Module
```
Generate a complete auth module for the Express TypeScript backend:
1. User Mongoose model with: email, passwordHash, name, role, tokenBalance, refreshToken, resetPasswordToken fields
2. Auth service with: register, login, refreshTokens, logout, forgotPassword, resetPassword methods
3. JWT issuance: accessToken (15m) + refreshToken (7d), stored in DB
4. bcryptjs password hashing with 12 rounds
5. authenticate middleware: extracts Bearer token, verifies JWT, attaches req.user
6. authorize middleware factory: authorize('admin') checks role
7. Auth controller with thin HTTP handlers delegating to service
8. Auth routes (POST /register, /login, /refresh, /logout, /forgot-password, /reset-password, GET /me)
9. Zod validation schemas for all auth endpoints
10. Full Winston logging for all auth events
```

### Instruction Block C — Provider Pattern
```
Implement the Strategy + Factory pattern for image generation providers in TypeScript:
1. IImageProvider interface with: generateImage(request), styleTransfer(params), supportedSizes(), supportedStyles()
2. ImageGenerationRequest type: prompt, width, height, style, steps, cfgScale, seed, format, outputFormat
3. OpenAIImageProvider implementing IImageProvider using openai SDK (DALL-E 3)
4. StabilityProvider implementing IImageProvider using axios to Stability AI REST API
5. ReplicateProvider implementing IImageProvider using axios to Replicate API
6. ImageProviderFactory with: static register(name, provider), static getProvider(name) — throws AppError if not found
7. Register all providers at app startup in app.ts based on IMAGE_PROVIDER env var
8. Same pattern for LLM providers (ILLMProvider, OpenAILLMProvider, AnthropicProvider, LLMProviderFactory)
9. Same pattern for payment providers (IPaymentProvider, StripeProvider, RazorpayProvider, PaymentProviderFactory)
10. Full error handling and logging in every provider method
```

### Instruction Block D — Queue System
```
Implement BullMQ job queue for image generation in TypeScript:
1. ImageJobData type: userId, prompt, enhancedPrompt, model, style, width, height, format, steps, cfgScale, seed, tokenCost, jobType, referenceImageUrl?, styleStrength?
2. imageQueue.ts: BullMQ Queue with connection to Redis, default options (3 attempts, exponential backoff)
3. imageWorker.ts: BullMQ Worker with concurrency=10, calls generationService.processJob(job)
4. generationService.processJob: 
   - Gets provider via factory
   - Calls provider.generateImage or .styleTransfer
   - Uploads result to S3 via storageService
   - Updates job in MongoDB
   - Emits events via JobEventEmitter
   - Refunds tokens on failure
5. JobEventEmitter: EventEmitter subclass with emitProgress, emitDone, emitFailed methods
6. SSE endpoint GET /api/image/jobs/:jobId/stream that subscribes to JobEventEmitter and streams events
7. Proper worker event handlers: completed, failed, error, stalled
8. Full logging throughout
```

### Instruction Block E — Token & Payment
```
Implement token wallet and payment system in TypeScript:
1. Transaction Mongoose model: userId, type (credit/deduction/refund), tokens, amountUsd, paymentProvider, paymentId, imageJobId, balanceAfter, description
2. tokenService with: getBalance, validateSufficientBalance, deduct (optimistic), confirmDeduction, refund, credit, getTransactionHistory
3. Use MongoDB atomic $inc operations for balance updates to prevent race conditions
4. IPaymentProvider interface: createPaymentIntent, verifyWebhook, refund
5. StripeProvider: createPaymentIntent uses stripe.paymentIntents.create, verifyWebhook uses stripe.webhooks.constructEvent
6. RazorpayProvider: createPaymentIntent creates Razorpay order, verifyWebhook validates HMAC signature
7. PaymentProviderFactory
8. paymentService: initiateRecharge (creates intent), handleWebhook (processes event, credits tokens on success)
9. Wallet routes: GET /balance, GET /transactions, GET /packages, POST /recharge/initiate, POST /recharge/verify
10. Webhook routes for each payment provider with raw body parsing (required for signature verification)
```

### Instruction Block F — Prompt & Story
```
Implement prompt enhancement and story mode in TypeScript:
1. ILLMProvider interface: complete(systemPrompt, userPrompt) → Promise<string>
2. promptService.enhancePrompt: calls LLM with expert image prompt engineer system prompt, returns enhanced string
3. StoryScene type: sceneIndex, title, description, imagePrompt
4. Story Mongoose model: userId, title, rawText, scenes[]
5. promptService.generateStoryScenes: calls LLM with storytelling system prompt, parses JSON response
6. storyService: createStory, getScenes, updateScenePrompt, generateAllScenePrompts
7. Story routes: POST /analyse, GET /:id, PATCH /:id/scenes/:index, POST /:id/scenes/:index/generate
8. promptService.enhancePrompt also accepts targetModel to tailor prompt for specific model strengths
9. Full error handling: if LLM returns invalid JSON for scenes, retry once with cleaner instruction
10. Cache enhanced prompts in Redis for 1 hour (same raw prompt + style = same result)
```

### Instruction Block G — Next.js Frontend
```
Generate the Next.js 15 frontend with App Router, TypeScript, Tailwind CSS, Zustand, and TanStack Query:
1. Root layout with: AuthProvider (next-auth SessionProvider), QueryProvider (TanStack), ToastProvider
2. Auth pages: /login and /register with React Hook Form + Zod validation, calls backend auth endpoints
3. Protected route layout for /dashboard/* — redirects to /login if no session
4. Dashboard sidebar with nav links: Generate, Story, Gallery, Style Transfer, Wallet, Settings
5. apiClient.ts: Axios instance with base URL from env, Bearer token from session, 401 → auto refresh
6. generationStore.ts: Zustand store for active jobs (array of {jobId, status, progress, imageUrl})
7. Generate page: GeneratorForm with all controls, calls POST /api/image/generate, spawns useGenerationJob hook per jobId
8. useGenerationJob hook: EventSource SSE connection to /api/image/jobs/:jobId/stream, updates store
9. ParallelGrid: maps store.jobs to ImageCard components, each card shows progress bar → image on done
10. Wallet page: balance card, recharge modal with package selection and Stripe Elements integration
```

### Instruction Block H — Story Mode Frontend
```
Generate the Story Mode page in Next.js/React:
1. StoryInput: controlled textarea with character count, "Analyse Story" button, loading state
2. On submit: POST /api/story/analyse → shows SceneList
3. SceneList renders SceneCard for each scene in order
4. SceneCard: scene number badge, title, description text, editable imagePrompt textarea (auto-saves on blur via PATCH), "Generate Image" button, progress bar, image result
5. "Generate All" button at top: calls generate endpoint for all pending scenes in parallel, uses useParallelJobs
6. useStory hook: manages story state, handles analyse call, handles individual and bulk generation
7. StoryGallery at bottom: masonry grid of all completed scene images with scene title captions
8. Stories are persisted — user can navigate away and return to see state
9. Each SceneCard shows token cost estimate for that scene's current params
10. Empty state: illustrated prompt to paste a story
```

---

## QUICK START COMMANDS

```bash
# Clone and setup
mkdir ai-image-generator && cd ai-image-generator

# Backend
cd backend
npm install
cp .env.example .env   # fill in your keys
docker-compose up -d   # starts MongoDB + Redis
npm run dev            # http://localhost:4000

# Frontend
cd ../frontend
npm install
cp .env.local.example .env.local   # fill in keys
npm run dev            # http://localhost:3000
```

## KEY ARCHITECTURAL DECISIONS SUMMARY

| Decision | Choice | Reason |
|----------|--------|--------|
| Job queue | BullMQ + Redis | Persistent, retryable, rate-limitable jobs |
| Parallel generation | One BullMQ job per image, Promise.all at service layer | Independent retry, independent progress tracking |
| Token safety | Optimistic deduction + confirm/refund | No double-spend across parallel jobs |
| Provider switching | Strategy + Factory pattern | Zero code change to swap model or payment provider |
| Real-time updates | SSE (EventSource) | Simpler than WebSocket, works through proxies, fire-and-forget |
| DB access | Repository pattern | Testable, mockable, single source of truth for queries |
| Config validation | Zod at startup | App never starts with missing env vars |
| Logging | Winston with service tag | Structured JSON in prod, pretty in dev, searchable by service/jobId/userId |
