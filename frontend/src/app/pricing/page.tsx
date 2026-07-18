import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle, ArrowRight, Zap, Star, Sparkles, Info } from 'lucide-react';
import MarketingNav from '@/components/marketing/MarketingNav';
import MarketingFooter from '@/components/marketing/MarketingFooter';

export const metadata: Metadata = {
  title: 'Pricing — PikPook AI Image, Video & Audio Generator',
  description:
    'Transparent, pay-as-you-go pricing for AI image generation, video creation, and audio synthesis. No subscriptions. Tokens never expire. Start free with 100 tokens.',
  keywords:
    'AI image generator pricing, AI video generator cost, AI audio generator price, DALL-E 3 pricing, Stable Diffusion pricing, Runway pricing, ElevenLabs pricing',
  openGraph: {
    title: 'PikPook Pricing — Pay Only for What You Create',
    description: 'No subscriptions. Buy tokens once, use them forever. 100 free tokens on signup.',
    type: 'website',
  },
  alternates: { canonical: 'https://pikpook.com/pricing' },
};

const TOKEN_PACKAGES = [
  {
    name: 'Free',
    price: '$0',
    priceNote: 'On signup',
    tokens: 100,
    bonus: 0,
    total: 100,
    highlight: false,
    cta: 'Get Started Free',
    ctaHref: '/register',
    features: [
      '100 tokens on signup',
      'All AI models available',
      'Standard queue priority',
      'PNG & JPEG export',
      'Community support',
    ],
  },
  {
    name: 'Starter',
    price: '₹499',
    priceNote: 'One-time purchase',
    tokens: 500,
    bonus: 50,
    total: 550,
    highlight: false,
    cta: 'Buy Starter Pack',
    ctaHref: '/register',
    features: [
      '500 tokens total (500 + 50 bonus)',
      'All AI models available',
      'Standard queue priority',
      'PNG, JPEG & WebP export',
      'Email support',
    ],
  },
  {
    name: 'Basic',
    price: '₹1499',
    priceNote: 'One-time purchase',
    tokens: 1500,
    bonus: 250,
    total: 1750,
    highlight: false,
    cta: 'Buy Basic Pack',
    ctaHref: '/register',
    features: [
      '1,750 tokens total (1,500 + 250 bonus)',
      'All AI models available',
      'High queue priority',
      'All export formats',
      'Email support',
    ],
  },
  {
    name: 'Pro',
    price: '₹2999',
    priceNote: 'One-time purchase',
    tokens: 3000,
    bonus: 800,
    total: 3800,
    highlight: true,
    cta: 'Buy Pro Pack',
    ctaHref: '/register',
    features: [
      '3,800 tokens total (3,000 + 800 bonus)',
      'All AI models available',
      'Highest queue priority',
      'All export formats + bulk download',
      'Priority email support',
      'Parallel generation (up to 8)',
      'Advanced generation settings',
    ],
  },
  {
    name: 'Business',
    price: '₹5999',
    priceNote: 'One-time purchase',
    tokens: 6000,
    bonus: 2000,
    total: 8000,
    highlight: false,
    cta: 'Buy Business Pack',
    ctaHref: '/register',
    features: [
      '8,000 tokens total (6,000 + 2,000 bonus)',
      'All AI models available',
      'Dedicated queue priority',
      'All export formats + API access',
      'Priority support + SLA',
      'Parallel generation (up to 8)',
      'Team sharing & collaboration',
      'Commercial license included',
    ],
  },
];

const IMAGE_MODELS = [
  { model: 'Flux Schnell', provider: 'Black Forest Labs', tokens: 2, note: 'Fastest — under 5 seconds', quality: 'Standard' },
  { model: 'Flux Dev', provider: 'Black Forest Labs', tokens: 5, note: 'Balanced speed & quality', quality: 'High' },
  { model: 'Stable Diffusion XL', provider: 'Stability AI', tokens: 3, note: 'Great for artistic styles', quality: 'High' },
  { model: 'DALL-E 2', provider: 'OpenAI', tokens: 5, note: '256px to 1024px', quality: 'Standard' },
  { model: 'Google Imagen 3', provider: 'Google', tokens: 8, note: 'Photorealistic quality', quality: 'High' },
  { model: 'Stable Image Core', provider: 'Stability AI', tokens: 8, note: 'High-fidelity images', quality: 'High' },
  { model: 'Flux Pro', provider: 'Black Forest Labs', tokens: 10, note: 'Professional-grade output', quality: 'Ultra' },
  { model: 'DALL-E 3 Standard', provider: 'OpenAI', tokens: 10, note: '1024×1024 standard', quality: 'Ultra' },
  { model: 'DALL-E 3 HD', provider: 'OpenAI', tokens: 15, note: '1024×1024 to 1792×1024 HD', quality: 'Ultra' },
  { model: 'Stable Image Ultra', provider: 'Stability AI', tokens: 15, note: 'Highest Stability quality', quality: 'Ultra' },
];

const VIDEO_MODELS = [
  { model: 'Stability Video Diffusion', provider: 'Stability AI', tokens: 15, duration: '4 sec', note: 'Image-to-video' },
  { model: 'Luma Dream Machine', provider: 'Luma AI', tokens: 20, duration: '5 sec', note: 'Text & image-to-video' },
  { model: 'Kling AI Standard', provider: 'Kuaishou', tokens: 20, duration: '5 sec', note: 'Cinematic motion' },
  { model: 'Runway Gen-3 Turbo', provider: 'Runway ML', tokens: 25, duration: '5 sec', note: 'Fast generation' },
  { model: 'Kling AI Pro', provider: 'Kuaishou', tokens: 35, duration: '10 sec', note: 'Extended + higher quality' },
  { model: 'Runway Gen-3 Alpha', provider: 'Runway ML', tokens: 35, duration: '5 sec', note: 'Highest Runway quality' },
  { model: 'Google Veo 3', provider: 'Google', tokens: 50, duration: '8 sec', note: 'State-of-the-art video AI' },
  { model: 'Runway Gen-3 Alpha', provider: 'Runway ML', tokens: 60, duration: '10 sec', note: '10-second cinematic video' },
  { model: 'Google Veo 3 Extended', provider: 'Google', tokens: 90, duration: '16 sec', note: 'Longest available output' },
];

const AUDIO_MODELS = [
  { model: 'Google TTS Standard', provider: 'Google', tokens: 2, unit: 'per 1,000 chars', note: '40+ standard voices' },
  { model: 'Amazon Polly Standard', provider: 'Amazon AWS', tokens: 2, unit: 'per 1,000 chars', note: '60+ standard voices' },
  { model: 'Google TTS WaveNet', provider: 'Google', tokens: 4, unit: 'per 1,000 chars', note: 'Neural WaveNet voices' },
  { model: 'OpenAI TTS Standard', provider: 'OpenAI', tokens: 5, unit: 'per 1,000 chars', note: '6 natural voices' },
  { model: 'Amazon Polly Neural', provider: 'Amazon AWS', tokens: 5, unit: 'per 1,000 chars', note: 'Neural voice quality' },
  { model: 'ElevenLabs Standard', provider: 'ElevenLabs', tokens: 8, unit: 'per 1,000 chars', note: 'Ultra-realistic voices' },
  { model: 'OpenAI TTS HD', provider: 'OpenAI', tokens: 10, unit: 'per 1,000 chars', note: 'Highest OpenAI quality' },
  { model: 'ElevenLabs Turbo', provider: 'ElevenLabs', tokens: 10, unit: 'per 1,000 chars', note: 'Speed + quality balance' },
];

const STYLE_TRANSFER = [
  { type: 'Standard Style Transfer', tokens: 5, note: 'Up to 1024×1024 output' },
  { type: 'HD Style Transfer', tokens: 10, note: 'Up to 2048×2048 output' },
];

const ADDITIONAL = [
  { type: 'Prompt Enhancement (AI)', tokens: 1, note: 'LLM-powered prompt improvement' },
  { type: 'Story Scene Extraction', tokens: 2, note: 'Per story (any length)' },
  { type: 'Image Upscaling (2×)', tokens: 3, note: 'AI upscaling enhancement' },
  { type: 'Image Upscaling (4×)', tokens: 5, note: 'Pro-grade upscaling' },
];

const QUALITY_COLORS: Record<string, string> = {
  Standard: 'bg-slate-100 text-slate-600',
  High: 'bg-blue-50 text-blue-600',
  Ultra: 'bg-purple-50 text-purple-600',
};

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <MarketingNav />

      {/* Header */}
      <section className="py-20 px-6 text-center border-b border-slate-200 bg-gradient-to-b from-white to-slate-50">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary-50 border border-primary-200 text-primary-700 text-sm font-medium px-4 py-1.5 rounded-full mb-6">
            <Zap className="h-4 w-4" />
            Tokens never expire — buy once, use any time
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
            Simple, Honest Pricing
          </h1>
          <p className="text-slate-600 text-lg max-w-xl mx-auto leading-relaxed">
            No subscriptions. No hidden fees. Buy token packs one time and use them to generate images, videos,
            and audio at your own pace. Start completely free.
          </p>
        </div>
      </section>

      {/* Token Packages */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 text-center mb-12">Token Packages</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {TOKEN_PACKAGES.map((pkg) => (
              <div
                key={pkg.name}
                className={`relative rounded-2xl p-6 border flex flex-col ${
                  pkg.highlight
                    ? 'bg-primary-50 border-primary-500 ring-2 ring-primary-500/50 shadow-xl shadow-primary-600/15'
                    : 'bg-white border-slate-200'
                }`}
              >
                {pkg.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="inline-flex items-center gap-1 bg-primary-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                      <Star className="h-3 w-3 fill-white" /> Most Popular
                    </span>
                  </div>
                )}

                <div className="mb-5">
                  <div className="text-sm font-semibold text-slate-600 mb-1">{pkg.name}</div>
                  <div className="text-3xl font-bold text-slate-900 mb-1">{pkg.price}</div>
                  <div className="text-xs text-slate-500">{pkg.priceNote}</div>
                </div>

                <div className="bg-slate-100 rounded-xl p-3 mb-5 text-center">
                  <div className="text-2xl font-bold text-slate-900">{pkg.total.toLocaleString()}</div>
                  <div className="text-xs text-slate-500">
                    tokens{pkg.bonus > 0 && ` (+${pkg.bonus} bonus)`}
                  </div>
                </div>

                <ul className="space-y-2 flex-1 mb-6">
                  {pkg.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-slate-600">
                      <CheckCircle className="h-3.5 w-3.5 text-green-500 shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>

                <Link href={pkg.ctaHref}>
                  <button
                    className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors ${
                      pkg.highlight
                        ? 'bg-primary-600 hover:bg-primary-500 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-200'
                    }`}
                  >
                    {pkg.cta}
                  </button>
                </Link>
              </div>
            ))}
          </div>

          <p className="text-center text-sm text-slate-500 mt-8 flex items-center justify-center gap-2">
            <Info className="h-4 w-4" />
            All purchases are one-time. Tokens never expire and roll over to future purchases.
          </p>
        </div>
      </section>

      {/* What Can You Create */}
      <section className="py-4 px-6 bg-white border-y border-slate-200">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 py-10 text-center">
          {[
            { label: 'Images with DALL-E 3', value: '~33', unit: 'per Pro pack' },
            { label: 'Runway videos (5s)', value: '~143', unit: 'per Pro pack' },
            { label: 'ElevenLabs audio clips', value: '~625+', unit: 'per Pro pack' },
            { label: 'Flux Schnell images', value: '~2,500', unit: 'per Pro pack' },
          ].map((item) => (
            <div key={item.label}>
              <div className="text-3xl font-bold text-primary-600 mb-1">{item.value}</div>
              <div className="text-sm font-semibold text-slate-900 mb-0.5">{item.label}</div>
              <div className="text-xs text-slate-500">{item.unit}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Image Model Pricing */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-2">Image Generation</h2>
          <p className="text-slate-500 mb-8">Token cost per image generated.</p>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200">
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Model</th>
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Provider</th>
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Quality</th>
                  <th className="text-right px-5 py-4 text-slate-600 font-semibold">Tokens / Image</th>
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Note</th>
                </tr>
              </thead>
              <tbody>
                {IMAGE_MODELS.map((m, i) => (
                  <tr
                    key={m.model + m.tokens}
                    className={`border-b border-slate-100 hover:bg-slate-50 transition-colors ${i % 2 === 0 ? '' : 'bg-slate-50'}`}
                  >
                    <td className="px-5 py-4 font-medium text-slate-900">{m.model}</td>
                    <td className="px-5 py-4 text-slate-600">{m.provider}</td>
                    <td className="px-5 py-4">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${QUALITY_COLORS[m.quality]}`}>
                        {m.quality}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right font-bold text-primary-600">{m.tokens}</td>
                    <td className="px-5 py-4 text-slate-500 text-xs">{m.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-400 mt-3 flex items-start gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            Larger resolutions (e.g. 1792×1024) may cost 1.5× the base token rate. Parallel generation uses tokens per image, not per request.
          </p>
        </div>
      </section>

      {/* Video Model Pricing */}
      <section className="py-20 px-6 bg-white border-y border-slate-200">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-2">Video Generation</h2>
          <p className="text-slate-500 mb-8">Token cost per video generated.</p>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200">
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Model</th>
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Provider</th>
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Duration</th>
                  <th className="text-right px-5 py-4 text-slate-600 font-semibold">Tokens / Video</th>
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Note</th>
                </tr>
              </thead>
              <tbody>
                {VIDEO_MODELS.map((m, i) => (
                  <tr
                    key={m.model + m.tokens + m.duration}
                    className={`border-b border-slate-100 hover:bg-slate-50 transition-colors ${i % 2 === 0 ? '' : 'bg-slate-50'}`}
                  >
                    <td className="px-5 py-4 font-medium text-slate-900">{m.model}</td>
                    <td className="px-5 py-4 text-slate-600">{m.provider}</td>
                    <td className="px-5 py-4">
                      <span className="text-xs font-medium bg-purple-50 text-purple-600 px-2 py-0.5 rounded-full">
                        {m.duration}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right font-bold text-primary-600">{m.tokens}</td>
                    <td className="px-5 py-4 text-slate-500 text-xs">{m.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-400 mt-3 flex items-start gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            Video generation typically takes 1–5 minutes. Jobs are queued and processed in the background — you&apos;ll be notified when ready.
          </p>
        </div>
      </section>

      {/* Audio Model Pricing */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-2">Audio & Speech Generation</h2>
          <p className="text-slate-500 mb-8">Token cost per 1,000 characters of text input.</p>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200">
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Model</th>
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Provider</th>
                  <th className="text-right px-5 py-4 text-slate-600 font-semibold">Tokens / 1K chars</th>
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Note</th>
                </tr>
              </thead>
              <tbody>
                {AUDIO_MODELS.map((m, i) => (
                  <tr
                    key={m.model}
                    className={`border-b border-slate-100 hover:bg-slate-50 transition-colors ${i % 2 === 0 ? '' : 'bg-slate-50'}`}
                  >
                    <td className="px-5 py-4 font-medium text-slate-900">{m.model}</td>
                    <td className="px-5 py-4 text-slate-600">{m.provider}</td>
                    <td className="px-5 py-4 text-right font-bold text-primary-600">{m.tokens}</td>
                    <td className="px-5 py-4 text-slate-500 text-xs">{m.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-400 mt-3 flex items-start gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            1,000 characters ≈ 150–180 spoken words (roughly 1 minute of audio). Audio files are delivered as high-quality MP3.
          </p>
        </div>
      </section>

      {/* Style Transfer & Additional */}
      <section className="py-20 px-6 bg-white border-t border-slate-200">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-12">
          {/* Style Transfer */}
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Style Transfer</h2>
            <p className="text-slate-500 mb-6 text-sm">Upload an image and transform it into any artistic style.</p>
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200">
                    <th className="text-left px-5 py-3 text-slate-600 font-semibold">Type</th>
                    <th className="text-right px-5 py-3 text-slate-600 font-semibold">Tokens</th>
                  </tr>
                </thead>
                <tbody>
                  {STYLE_TRANSFER.map((s, i) => (
                    <tr key={s.type} className={`border-b border-slate-100 last:border-0 ${i % 2 === 0 ? '' : 'bg-slate-50'}`}>
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-900">{s.type}</div>
                        <div className="text-xs text-slate-500">{s.note}</div>
                      </td>
                      <td className="px-5 py-3 text-right font-bold text-primary-600">{s.tokens}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Additional features */}
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Additional Features</h2>
            <p className="text-slate-500 mb-6 text-sm">Optional enhancements and utilities.</p>
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200">
                    <th className="text-left px-5 py-3 text-slate-600 font-semibold">Feature</th>
                    <th className="text-right px-5 py-3 text-slate-600 font-semibold">Tokens</th>
                  </tr>
                </thead>
                <tbody>
                  {ADDITIONAL.map((a, i) => (
                    <tr key={a.type} className={`border-b border-slate-100 last:border-0 ${i % 2 === 0 ? '' : 'bg-slate-50'}`}>
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-900">{a.type}</div>
                        <div className="text-xs text-slate-500">{a.note}</div>
                      </td>
                      <td className="px-5 py-3 text-right font-bold text-primary-600">{a.tokens}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Market Comparison */}
      <section className="py-20 px-6 border-t border-slate-200">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-3">How We Compare to Market Rates</h2>
            <p className="text-slate-500 max-w-xl mx-auto">
              PikPook aggregates top AI providers so you get competitive pricing, one billing system, and zero API management overhead.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200">
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Service</th>
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Direct API Price</th>
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">PikPook Price</th>
                  <th className="text-left px-5 py-4 text-slate-600 font-semibold">Advantage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  { service: 'DALL-E 3 HD image', direct: '$0.080 / image', pikpook: '15 tokens (~$0.12)', advantage: 'All models, one wallet' },
                  { service: 'Flux Pro image', direct: '$0.055 / image', pikpook: '10 tokens (~$0.08)', advantage: 'No Replicate API key needed' },
                  { service: 'Stable Diffusion XL', direct: '$0.003–0.008 / image', pikpook: '3 tokens (~$0.02)', advantage: 'Managed infra, no setup' },
                  { service: 'Runway Gen-3 (5s)', direct: '$0.25 / video', pikpook: '35 tokens (~$0.28)', advantage: 'Built-in queue & storage' },
                  { service: 'ElevenLabs TTS', direct: '$0.30 / 1K chars', pikpook: '8 tokens (~$0.06)', advantage: 'Significant savings at scale' },
                  { service: 'OpenAI TTS HD', direct: '$0.030 / 1K chars', pikpook: '10 tokens (~$0.08)', advantage: 'Integrated with image workflow' },
                  { service: 'Midjourney Pro', direct: '$60/month unlimited', pikpook: 'Pay only what you use', advantage: 'No wasted subscription cost' },
                ].map((row, i) => (
                  <tr key={row.service} className={`hover:bg-slate-50 transition-colors ${i % 2 === 0 ? '' : 'bg-slate-50'}`}>
                    <td className="px-5 py-4 font-medium text-slate-900">{row.service}</td>
                    <td className="px-5 py-4 text-slate-500">{row.direct}</td>
                    <td className="px-5 py-4 text-primary-600 font-medium">{row.pikpook}</td>
                    <td className="px-5 py-4 text-green-600 text-xs font-medium">{row.advantage}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-400 mt-3">
            * Prices are approximate and subject to change. PikPook price is shown at $0.008/token (Pro pack rate). Direct API prices as of Q2 2025.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 px-6 bg-white border-t border-slate-200">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 text-center mb-10">Pricing FAQ</h2>
          <div className="space-y-4">
            {[
              { q: 'Do tokens expire?', a: 'No. Your tokens never expire and carry over indefinitely. Buy now, use whenever you want.' },
              { q: 'Can I get a refund on unused tokens?', a: 'Yes. Unused tokens are eligible for a refund within 30 days of purchase. See our Refund Policy for full details.' },
              { q: 'Is there a free plan?', a: 'Every new account gets 100 free tokens — no credit card required. That\'s enough to generate ~10 images, 2 videos, or many audio clips.' },
              { q: 'Can I use generated content commercially?', a: 'Yes. All content generated on PikPook includes a full commercial license. Use it in products, marketing, social media, or client work.' },
              { q: 'Do you offer API access?', a: 'API access is available on the Business plan and above. Contact us for custom enterprise pricing and volume discounts.' },
              { q: 'What payment methods do you accept?', a: 'We accept all major credit/debit cards (Visa, Mastercard, Amex), UPI, and net banking via Razorpay and Stripe.' },
            ].map((faq) => (
              <details key={faq.q} className="group bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
                <summary className="flex items-center justify-between px-6 py-5 cursor-pointer list-none gap-4">
                  <span className="text-sm font-semibold text-slate-900">{faq.q}</span>
                  <span className="text-slate-500 text-lg group-open:rotate-45 transition-transform shrink-0">+</span>
                </summary>
                <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-200 pt-4">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 bg-gradient-to-b from-slate-50 to-primary-50/50 border-t border-slate-200">
        <div className="max-w-2xl mx-auto text-center">
          <Sparkles className="h-10 w-10 text-primary-600 mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Start with 100 free tokens</h2>
          <p className="text-slate-600 mb-8">No credit card. No commitment. Just create.</p>
          <Link href="/register">
            <button className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-bold px-10 py-4 rounded-xl text-base transition-all shadow-xl shadow-primary-600/20">
              Create Free Account <ArrowRight className="h-5 w-5" />
            </button>
          </Link>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
