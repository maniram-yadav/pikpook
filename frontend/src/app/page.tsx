import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Sparkles, Image, Video, Music, Palette, BookOpen, Zap,
  Star, Shield, Globe, ArrowRight, CheckCircle, Users,
  Clock, Cpu, Lock, ChevronDown, Play,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import MarketingNav from '@/components/marketing/MarketingNav';
import MarketingFooter from '@/components/marketing/MarketingFooter';

export const metadata: Metadata = {
  title: 'PikPook — AI Image, Video & Audio Generator | Create Stunning AI Content',
  description:
    'Generate stunning AI images, videos, and audio with DALL-E 3, Stable Diffusion, Runway, ElevenLabs & more. Pay-as-you-go tokens. Start free today — no subscription required.',
  keywords:
    'AI image generator, text to image AI, AI video generator, text to video, AI audio generator, DALL-E 3, Stable Diffusion, Flux Pro, Runway AI, ElevenLabs, style transfer, AI art generator, AI content creation',
  openGraph: {
    title: 'PikPook — AI Image, Video & Audio Generator',
    description:
      'Generate stunning AI images, videos, and audio with the world\'s top AI models. Start free with 100 tokens.',
    type: 'website',
    url: 'https://pikpook.com',
    siteName: 'PikPook',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PikPook — AI Image, Video & Audio Generator',
    description:
      'Generate stunning AI images, videos, and audio content in seconds. 10+ top AI models in one platform.',
    site: '@pikpook',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
  alternates: { canonical: 'https://pikpook.com' },
};

const FEATURES = [
  {
    icon: Image,
    title: 'AI Image Generation',
    description:
      'Turn any text prompt into photorealistic images, illustrations, or artistic masterpieces using DALL-E 3, Stable Diffusion XL, Flux Pro, and Google Imagen.',
    badge: '10+ Models',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
  },
  {
    icon: Video,
    title: 'AI Video Generation',
    description:
      'Create stunning cinematic videos from text or images using Runway Gen-3, Google Veo 3, Kling, and Luma Dream Machine.',
    badge: '6+ Models',
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
  },
  {
    icon: Music,
    title: 'AI Audio & Speech',
    description:
      'Generate lifelike voiceovers, narrations, and sound effects using OpenAI TTS, ElevenLabs, and Google TTS with 100+ voices.',
    badge: '4+ Providers',
    color: 'text-green-400',
    bg: 'bg-green-500/10',
  },
  {
    icon: Palette,
    title: 'Style Transfer',
    description:
      'Upload any photo and transform it into oil paintings, anime art, watercolors, cinematic stills, or any artistic style you can imagine.',
    badge: 'Any Style',
    color: 'text-orange-400',
    bg: 'bg-orange-500/10',
  },
  {
    icon: BookOpen,
    title: 'Story Mode',
    description:
      'Paste your story or script and watch AI automatically extract scenes and generate beautiful sequential illustrations — frame by frame.',
    badge: 'Auto Scenes',
    color: 'text-pink-400',
    bg: 'bg-pink-500/10',
  },
  {
    icon: Zap,
    title: 'Prompt Enhancer',
    description:
      'Our AI-powered prompt assistant turns simple descriptions into rich, detailed prompts that consistently produce better, more stunning results.',
    badge: 'AI-Powered',
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Choose Your Creation Type',
    description:
      'Pick from image, video, audio, style transfer, or story mode. Select your preferred AI model from 15+ world-class providers.',
  },
  {
    step: '02',
    title: 'Describe What You Want',
    description:
      'Type your prompt in plain English. Use our AI prompt enhancer to make it even more powerful, or pick from hundreds of style presets.',
  },
  {
    step: '03',
    title: 'Generate & Download',
    description:
      'Click generate and watch your creation come to life in seconds. Download in full quality — yours to use however you want.',
  },
];

const MODELS = [
  { name: 'DALL-E 3', category: 'Image', provider: 'OpenAI' },
  { name: 'Stable Diffusion XL', category: 'Image', provider: 'Stability AI' },
  { name: 'Flux Pro', category: 'Image', provider: 'Black Forest Labs' },
  { name: 'Google Imagen 3', category: 'Image', provider: 'Google' },
  { name: 'Runway Gen-3', category: 'Video', provider: 'Runway ML' },
  { name: 'Google Veo 3', category: 'Video', provider: 'Google' },
  { name: 'Kling AI', category: 'Video', provider: 'Kuaishou' },
  { name: 'Luma Dream Machine', category: 'Video', provider: 'Luma AI' },
  { name: 'ElevenLabs', category: 'Audio', provider: 'ElevenLabs' },
  { name: 'OpenAI TTS', category: 'Audio', provider: 'OpenAI' },
  { name: 'Google TTS', category: 'Audio', provider: 'Google' },
  { name: 'Stability Audio', category: 'Audio', provider: 'Stability AI' },
];

const TESTIMONIALS = [
  {
    name: 'Priya Sharma',
    role: 'UI/UX Designer',
    body: 'PikPook replaced three separate AI tools I was paying for. The style transfer alone saves me hours every week. Absolutely worth every token.',
    stars: 5,
  },
  {
    name: 'James Okafor',
    role: 'YouTube Creator',
    body: "The video generation quality blew me away. I'm making Runway and Kling videos without leaving one platform. Game changer for my channel thumbnails and intros.",
    stars: 5,
  },
  {
    name: 'Aiko Tanaka',
    role: 'Children\'s Book Author',
    body: 'Story Mode is pure magic. I paste a chapter, it extracts scenes and illustrates them perfectly. My publisher can\'t believe I produce art this fast.',
    stars: 5,
  },
  {
    name: 'Marcus Webb',
    role: 'Marketing Director',
    body: 'We use PikPook for all our campaign visuals now. The token system means we only pay for what we use. Our team of 8 runs on the Business plan — incredible ROI.',
    stars: 5,
  },
  {
    name: 'Fatima Al-Rashid',
    role: 'Indie Game Developer',
    body: 'Generated over 500 game assets and character illustrations using PikPook. The quality is unmatched and the parallel generation feature saves enormous time.',
    stars: 5,
  },
  {
    name: 'Luca Bernardi',
    role: 'Podcast Producer',
    body: "ElevenLabs-quality voiceovers without leaving PikPook? Yes please. I script it, generate audio, add it to my podcast — that's the whole workflow now.",
    stars: 5,
  },
];

const FAQS = [
  {
    q: 'What is PikPook?',
    a: 'PikPook is an all-in-one AI content creation platform that lets you generate images, videos, and audio using 15+ world-class AI models — including DALL-E 3, Stable Diffusion, Flux Pro, Runway, Google Veo 3, ElevenLabs, and more — from a single dashboard.',
  },
  {
    q: 'How does the token system work?',
    a: 'Tokens are our pay-as-you-go currency. Each creation consumes a small number of tokens based on the AI model and quality settings you choose. You buy token packs starting from $5, and they never expire. New accounts get 100 free tokens to start.',
  },
  {
    q: 'Do I own the images and videos I create?',
    a: 'Yes. All content you generate on PikPook belongs to you. You have full commercial rights to use your creations in products, marketing materials, social media, or any other purpose.',
  },
  {
    q: 'Which AI models are supported?',
    a: 'For images: DALL-E 3, DALL-E 2, Stable Diffusion XL, Stable Image Ultra, Flux Pro, Flux Dev, Flux Schnell, Google Imagen 3. For video: Runway Gen-3, Google Veo 3, Kling AI, Luma Dream Machine, Stability Video. For audio: OpenAI TTS, ElevenLabs, Google TTS, Amazon Polly.',
  },
  {
    q: 'How fast is image generation?',
    a: 'Most images generate in 5–30 seconds depending on the model and quality settings. Flux Schnell is our fastest model at under 5 seconds. Video generation typically takes 1–3 minutes.',
  },
  {
    q: 'Is there a free trial?',
    a: 'Yes! Every new account receives 100 free tokens — enough to generate roughly 10–20 images, 2–4 videos, or dozens of audio clips. No credit card required to sign up.',
  },
  {
    q: 'Can I generate multiple images at once?',
    a: 'Absolutely. Our parallel generation feature lets you create up to 8 images simultaneously in a single request — perfect for comparing styles, variations, and compositions.',
  },
  {
    q: 'What image formats and sizes are supported?',
    a: 'We support PNG, JPEG, and WebP formats. Image sizes range from 512×512 to 2048×2048 pixels depending on the model. Video outputs in MP4 at up to 1080p.',
  },
];

const STATS = [
  { value: '2M+', label: 'Creations Generated' },
  { value: '50K+', label: 'Happy Creators' },
  { value: '15+', label: 'AI Models' },
  { value: '99.9%', label: 'Uptime SLA' },
];

const BENEFITS = [
  { icon: Shield, text: 'Enterprise-grade security & privacy' },
  { icon: Globe, text: 'Global CDN — fast everywhere' },
  { icon: Lock, text: 'You own all generated content' },
  { icon: Clock, text: 'Tokens never expire' },
  { icon: Cpu, text: 'GPU-accelerated generation' },
  { icon: Users, text: 'Team & API access on Business plan' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-dark-900 text-dark-50">
      <MarketingNav />

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative overflow-hidden flex flex-col items-center justify-center text-center px-6 pt-24 pb-28">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[600px] bg-primary-600/10 rounded-full blur-[120px]" />
          <div className="absolute top-0 right-1/4 w-[400px] h-[300px] bg-purple-600/8 rounded-full blur-[100px]" />
        </div>

        <div className="relative max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary-900/50 border border-primary-700/50 text-primary-300 text-sm font-medium px-4 py-1.5 rounded-full mb-8">
            <Sparkles className="h-4 w-4" />
            100 Free Tokens — No Credit Card Required
          </div>

          <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold leading-tight tracking-tight text-white">
            Create Anything with{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-purple-400">
              AI
            </span>
          </h1>

          <p className="mt-6 text-lg md:text-xl text-dark-200 max-w-2xl mx-auto leading-relaxed">
            Generate stunning images, cinematic videos, and lifelike audio using 15+ world-class AI models —
            DALL-E 3, Runway, ElevenLabs &amp; more — all from one powerful platform.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <button className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-semibold px-8 py-4 rounded-xl text-base transition-all shadow-xl shadow-primary-900/40 hover:shadow-primary-800/50 hover:-translate-y-0.5">
                Start Creating Free
                <ArrowRight className="h-5 w-5" />
              </button>
            </Link>
            <Link href="/pricing">
              <button className="inline-flex items-center gap-2 bg-dark-700 hover:bg-dark-600 text-white font-semibold px-8 py-4 rounded-xl text-base border border-dark-500 hover:border-dark-400 transition-all">
                View Pricing
              </button>
            </Link>
          </div>

          <p className="mt-5 text-sm text-dark-300">
            Free to try &bull; No subscription &bull; Pay only for what you use
          </p>
        </div>
      </section>

      {/* ── Stats Bar ────────────────────────────────────────── */}
      <section className="border-y border-dark-600 bg-dark-800/70 py-10">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {STATS.map(({ value, label }) => (
            <div key={label}>
              <div className="text-3xl font-bold text-white mb-1">{value}</div>
              <div className="text-sm text-dark-300">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────── */}
      <section id="features" className="py-24 px-6 scroll-mt-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Everything You Need to Create
            </h2>
            <p className="text-dark-200 max-w-2xl mx-auto text-lg">
              Six powerful creation modes, fifteen-plus AI models, and a seamless workflow — all in one place.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group bg-dark-800 rounded-2xl p-7 border border-dark-600 hover:border-dark-400 transition-all hover:-translate-y-1 hover:shadow-2xl hover:shadow-dark-900/50"
              >
                <div className={`inline-flex p-3 rounded-xl ${f.bg} mb-4`}>
                  <f.icon className={`h-6 w-6 ${f.color}`} />
                </div>
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-lg font-semibold text-white">{f.title}</h3>
                  <span className="text-xs font-medium bg-dark-600 text-dark-100 px-2 py-0.5 rounded-full ml-3 shrink-0">
                    {f.badge}
                  </span>
                </div>
                <p className="text-sm text-dark-200 leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────────────── */}
      <section className="py-24 px-6 bg-dark-800/40 border-y border-dark-600">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">How It Works</h2>
            <p className="text-dark-200 text-lg">From idea to finished creation in under 30 seconds.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {STEPS.map((s, i) => (
              <div key={s.step} className="relative text-center">
                {i < STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-10 left-full w-full h-px bg-gradient-to-r from-dark-500 to-transparent z-10" />
                )}
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-primary-600/15 border border-primary-700/40 mb-6">
                  <span className="text-2xl font-bold text-primary-400">{s.step}</span>
                </div>
                <h3 className="text-lg font-semibold text-white mb-3">{s.title}</h3>
                <p className="text-sm text-dark-200 leading-relaxed">{s.description}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-14">
            <Link href="/register">
              <button className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-semibold px-8 py-4 rounded-xl text-base transition-all shadow-lg shadow-primary-900/30">
                Try It Free Now <ArrowRight className="h-5 w-5" />
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── AI Models ────────────────────────────────────────── */}
      <section className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Powered by the World&apos;s Best AI Models
            </h2>
            <p className="text-dark-200 text-lg max-w-2xl mx-auto">
              We integrate with every major AI provider so you always have access to the latest and greatest models.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {MODELS.map((m) => (
              <div
                key={m.name}
                className="bg-dark-800 border border-dark-600 rounded-xl p-4 flex flex-col gap-1 hover:border-dark-400 transition-colors"
              >
                <span className="text-xs font-medium text-primary-400 uppercase tracking-wide">{m.category}</span>
                <span className="text-sm font-semibold text-white">{m.name}</span>
                <span className="text-xs text-dark-300">{m.provider}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing Teaser ───────────────────────────────────── */}
      <section className="py-24 px-6 bg-gradient-to-b from-dark-800/40 to-dark-900 border-t border-dark-600">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-dark-200 text-lg mb-10 max-w-xl mx-auto">
            No monthly subscriptions. Buy tokens once and use them forever. Start free, scale as you grow.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            {[
              { name: 'Starter', price: '$5', tokens: '650 tokens', highlight: false },
              { name: 'Basic', price: '$15', tokens: '2,200 tokens', highlight: false },
              { name: 'Pro', price: '$30', tokens: '5,000 tokens', highlight: true },
              { name: 'Business', price: '$60', tokens: '11,500 tokens', highlight: false },
            ].map((p) => (
              <div
                key={p.name}
                className={`rounded-xl p-5 border ${
                  p.highlight
                    ? 'bg-primary-600/20 border-primary-500 ring-1 ring-primary-500'
                    : 'bg-dark-800 border-dark-600'
                }`}
              >
                {p.highlight && (
                  <span className="text-xs font-bold text-primary-300 uppercase tracking-wider block mb-1">
                    Most Popular
                  </span>
                )}
                <div className="text-lg font-bold text-white">{p.price}</div>
                <div className="text-sm font-semibold text-dark-100 mt-0.5">{p.name}</div>
                <div className="text-xs text-dark-300 mt-1">{p.tokens}</div>
              </div>
            ))}
          </div>

          <Link href="/pricing">
            <button className="inline-flex items-center gap-2 border border-primary-600 text-primary-400 hover:bg-primary-600/10 font-semibold px-8 py-4 rounded-xl text-base transition-all">
              See Full Pricing & Model Costs <ArrowRight className="h-5 w-5" />
            </button>
          </Link>
        </div>
      </section>

      {/* ── Testimonials ─────────────────────────────────────── */}
      <section className="py-24 px-6 border-t border-dark-600">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Loved by 50,000+ Creators
            </h2>
            <p className="text-dark-200 text-lg">
              From designers and filmmakers to authors and marketers — PikPook powers creative work at every level.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="bg-dark-800 rounded-2xl p-6 border border-dark-600 flex flex-col gap-4"
              >
                <div className="flex gap-1">
                  {Array.from({ length: t.stars }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-dark-100 text-sm leading-relaxed flex-1">&ldquo;{t.body}&rdquo;</p>
                <div>
                  <div className="text-sm font-semibold text-white">{t.name}</div>
                  <div className="text-xs text-dark-300">{t.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Benefits / Trust ─────────────────────────────────── */}
      <section className="py-16 px-6 bg-dark-800/40 border-y border-dark-600">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
            {BENEFITS.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="shrink-0 p-2 rounded-lg bg-primary-600/15">
                  <Icon className="h-5 w-5 text-primary-400" />
                </div>
                <span className="text-sm text-dark-100 font-medium">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section className="py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-dark-200 text-lg">Everything you need to know before you start creating.</p>
          </div>

          <div className="space-y-4">
            {FAQS.map((faq) => (
              <details
                key={faq.q}
                className="group bg-dark-800 border border-dark-600 rounded-xl overflow-hidden"
              >
                <summary className="flex items-center justify-between px-6 py-5 cursor-pointer list-none gap-4">
                  <span className="text-sm font-semibold text-white">{faq.q}</span>
                  <ChevronDown className="h-5 w-5 text-dark-300 shrink-0 group-open:rotate-180 transition-transform" />
                </summary>
                <div className="px-6 pb-5 text-sm text-dark-200 leading-relaxed border-t border-dark-600 pt-4">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ────────────────────────────────────────── */}
      <section className="py-24 px-6 bg-gradient-to-b from-dark-900 to-dark-800 border-t border-dark-600">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex p-4 rounded-2xl bg-primary-600/15 border border-primary-700/30 mb-6">
            <Sparkles className="h-8 w-8 text-primary-400" />
          </div>
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-5 leading-tight">
            Your first 100 tokens are on us.
          </h2>
          <p className="text-dark-200 text-lg mb-8 max-w-xl mx-auto">
            Sign up in 30 seconds, no credit card needed. Start generating images, videos, and audio right away.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <button className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-bold px-10 py-4 rounded-xl text-base transition-all shadow-xl shadow-primary-900/40 hover:-translate-y-0.5">
                Create My Free Account <ArrowRight className="h-5 w-5" />
              </button>
            </Link>
            <Link href="/about">
              <button className="inline-flex items-center gap-2 text-dark-100 hover:text-white font-semibold px-8 py-4 rounded-xl text-base border border-dark-500 hover:border-dark-400 bg-dark-800 transition-all">
                Learn About Us
              </button>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-6 text-sm text-dark-300">
            {['Free 100 tokens', 'No credit card', 'Cancel anytime', 'Commercial license included'].map((t) => (
              <div key={t} className="flex items-center gap-1.5">
                <CheckCircle className="h-4 w-4 text-green-500" />
                {t}
              </div>
            ))}
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
