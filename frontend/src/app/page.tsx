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
    color: 'text-blue-600',
    bg: 'bg-blue-50',
  },
  {
    icon: Video,
    title: 'AI Video Generation',
    description:
      'Create stunning cinematic videos from text or images using Runway Gen-3, Google Veo 3, Kling, and Luma Dream Machine.',
    badge: '6+ Models',
    color: 'text-purple-600',
    bg: 'bg-purple-50',
  },
  {
    icon: Music,
    title: 'AI Audio & Speech',
    description:
      'Generate lifelike voiceovers, narrations, and sound effects using OpenAI TTS, ElevenLabs, and Google TTS with 100+ voices.',
    badge: '4+ Providers',
    color: 'text-green-600',
    bg: 'bg-green-50',
  },
  {
    icon: Palette,
    title: 'Style Transfer',
    description:
      'Upload any photo and transform it into oil paintings, anime art, watercolors, cinematic stills, or any artistic style you can imagine.',
    badge: 'Any Style',
    color: 'text-orange-600',
    bg: 'bg-orange-50',
  },
  {
    icon: BookOpen,
    title: 'Story Mode',
    description:
      'Paste your story or script and watch AI automatically extract scenes and generate beautiful sequential illustrations — frame by frame.',
    badge: 'Auto Scenes',
    color: 'text-pink-600',
    bg: 'bg-pink-50',
  },
  {
    icon: Zap,
    title: 'Prompt Enhancer',
    description:
      'Our AI-powered prompt assistant turns simple descriptions into rich, detailed prompts that consistently produce better, more stunning results.',
    badge: 'AI-Powered',
    color: 'text-yellow-600',
    bg: 'bg-yellow-50',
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
    <div className="min-h-screen flex flex-col">
      <MarketingNav />

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative overflow-hidden flex flex-col items-center justify-center text-center px-6 pt-24 pb-28">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[600px] bg-primary-400/15 rounded-full blur-[120px] animate-float-slow" />
          <div className="absolute top-0 right-1/4 w-[400px] h-[300px] bg-purple-400/10 rounded-full blur-[100px] animate-float" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.03)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black,transparent)]" />
        </div>

        <div className="relative max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary-50 border border-primary-200 text-primary-700 text-sm font-medium px-4 py-1.5 rounded-full mb-8 shadow-sm shadow-primary-900/5 animate-fade-up hover:border-primary-300 hover:bg-primary-100/70 transition-colors">
            <Sparkles className="h-4 w-4 animate-pulse-slow" />
            100 Free Tokens — No Credit Card Required
          </div>

          <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold leading-tight tracking-tight text-slate-900 animate-fade-up [animation-delay:100ms]">
            Create Anything with{' '}
            <span className="text-transparent bg-clip-text bg-[length:200%_auto] bg-gradient-to-r from-primary-600 via-purple-500 to-primary-600 animate-gradient">
              AI
            </span>
          </h1>

          <p className="mt-6 text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed animate-fade-up [animation-delay:200ms]">
            Generate stunning images, cinematic videos, and lifelike audio using 15+ world-class AI models —
            DALL-E 3, Runway, ElevenLabs &amp; more — all from one powerful platform.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center animate-fade-up [animation-delay:300ms]">
            <Link href="/register">
              <button className="group inline-flex items-center gap-2 bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-500 hover:to-primary-400 text-white font-semibold px-8 py-4 rounded-xl text-base transition-all duration-300 shadow-lg shadow-primary-600/25 hover:shadow-xl hover:shadow-primary-600/35 hover:-translate-y-0.5 active:translate-y-0">
                Start Creating Free
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </button>
            </Link>
            <Link href="/pricing">
              <button className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-900 font-semibold px-8 py-4 rounded-xl text-base border border-slate-300 hover:border-primary-400 transition-all duration-300 hover:-translate-y-0.5 shadow-sm">
                View Pricing
              </button>
            </Link>
          </div>

          <p className="mt-5 text-sm text-slate-500 animate-fade-up [animation-delay:400ms]">
            Free to try &bull; No subscription &bull; Pay only for what you use
          </p>
        </div>
      </section>

      {/* ── Stats Bar ────────────────────────────────────────── */}
      <section className="border-y border-slate-200 bg-white py-10">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {STATS.map(({ value, label }) => (
            <div key={label} className="group cursor-default">
              <div className="text-3xl font-bold text-slate-900 mb-1 transition-colors group-hover:text-primary-600">{value}</div>
              <div className="text-sm text-slate-500">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────── */}
      <section id="features" className="py-24 px-6 scroll-mt-20 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
              Everything You Need to Create
            </h2>
            <p className="text-slate-600 max-w-2xl mx-auto text-lg">
              Six powerful creation modes, fifteen-plus AI models, and a seamless workflow — all in one place.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group relative bg-white rounded-2xl p-7 border border-slate-200 hover:border-primary-300 transition-all duration-300 hover:-translate-y-1.5 shadow-sm hover:shadow-xl hover:shadow-primary-900/10 overflow-hidden"
              >
                <div className="pointer-events-none absolute -right-8 -top-8 w-32 h-32 rounded-full bg-primary-500/0 group-hover:bg-primary-500/10 blur-2xl transition-colors duration-500" />
                <div className={`relative inline-flex p-3 rounded-xl ${f.bg} mb-4 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3`}>
                  <f.icon className={`h-6 w-6 ${f.color}`} />
                </div>
                <div className="relative flex items-start justify-between mb-2">
                  <h3 className="text-lg font-semibold text-slate-900">{f.title}</h3>
                  <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full ml-3 shrink-0 group-hover:bg-primary-50 group-hover:text-primary-700 transition-colors">
                    {f.badge}
                  </span>
                </div>
                <p className="relative text-sm text-slate-600 leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────────────── */}
      <section className="py-24 px-6 bg-white border-y border-slate-200">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">How It Works</h2>
            <p className="text-slate-600 text-lg">From idea to finished creation in under 30 seconds.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {STEPS.map((s, i) => (
              <div key={s.step} className="group relative text-center">
                {i < STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-10 left-full w-full h-px bg-gradient-to-r from-primary-300 via-slate-200 to-transparent z-10" />
                )}
                <div className="relative inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-primary-50 border border-primary-200 mb-6 shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:border-primary-400 group-hover:shadow-primary-600/20">
                  <span className="text-2xl font-bold text-primary-600">{s.step}</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-3">{s.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{s.description}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-14">
            <Link href="/register">
              <button className="inline-flex items-center gap-2 bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-500 hover:to-primary-400 text-white font-semibold px-8 py-4 rounded-xl text-base transition-all duration-300 shadow-md shadow-primary-600/20 hover:shadow-lg hover:shadow-primary-600/30 hover:-translate-y-0.5">
                Try It Free Now <ArrowRight className="h-5 w-5" />
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── AI Models ────────────────────────────────────────── */}
      <section className="py-24 px-6 bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
              Powered by the World&apos;s Best AI Models
            </h2>
            <p className="text-slate-600 text-lg max-w-2xl mx-auto">
              We integrate with every major AI provider so you always have access to the latest and greatest models.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {MODELS.map((m) => (
              <div
                key={m.name}
                className="group bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-1 hover:border-primary-300 transition-all duration-300 hover:-translate-y-0.5 shadow-sm hover:shadow-lg hover:shadow-primary-900/10"
              >
                <span className="text-xs font-medium text-primary-600 uppercase tracking-wide group-hover:text-primary-700">{m.category}</span>
                <span className="text-sm font-semibold text-slate-900">{m.name}</span>
                <span className="text-xs text-slate-500">{m.provider}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing Teaser ───────────────────────────────────── */}
      <section className="py-24 px-6 bg-gradient-to-b from-white to-primary-50/40 border-t border-slate-200">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-slate-600 text-lg mb-10 max-w-xl mx-auto">
            No monthly subscriptions. Buy tokens once and use them forever. Start free, scale as you grow.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            {[
              { name: 'Starter', price: '₹499', tokens: '550 tokens', highlight: false },
              { name: 'Basic', price: '₹1499', tokens: '1,750 tokens', highlight: false },
              { name: 'Pro', price: '₹2999', tokens: '3,800 tokens', highlight: true },
              { name: 'Business', price: '₹5999', tokens: '8,000 tokens', highlight: false },
            ].map((p) => (
              <div
                key={p.name}
                className={`rounded-xl p-5 border transition-all duration-300 hover:-translate-y-1 ${
                  p.highlight
                    ? 'bg-gradient-to-b from-primary-50 to-white border-primary-400 ring-1 ring-primary-400 shadow-lg shadow-primary-900/10'
                    : 'bg-white border-slate-200 hover:border-primary-300 shadow-sm'
                }`}
              >
                {p.highlight && (
                  <span className="text-xs font-bold text-primary-600 uppercase tracking-wider block mb-1">
                    Most Popular
                  </span>
                )}
                <div className="text-lg font-bold text-slate-900">{p.price}</div>
                <div className="text-sm font-semibold text-slate-700 mt-0.5">{p.name}</div>
                <div className="text-xs text-slate-500 mt-1">{p.tokens}</div>
              </div>
            ))}
          </div>

          <Link href="/pricing">
            <button className="inline-flex items-center gap-2 border border-primary-300 text-primary-700 hover:bg-primary-50 hover:border-primary-400 font-semibold px-8 py-4 rounded-xl text-base transition-all duration-300 bg-white">
              See Full Pricing & Model Costs <ArrowRight className="h-5 w-5" />
            </button>
          </Link>
        </div>
      </section>

      {/* ── Testimonials ─────────────────────────────────────── */}
      <section className="py-24 px-6 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
              Loved by 50,000+ Creators
            </h2>
            <p className="text-slate-600 text-lg">
              From designers and filmmakers to authors and marketers — PikPook powers creative work at every level.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="group bg-slate-50 rounded-2xl p-6 border border-slate-200 flex flex-col gap-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary-300 hover:bg-white shadow-sm hover:shadow-xl hover:shadow-primary-900/10"
              >
                <div className="flex items-center justify-between">
                  <div className="flex gap-1">
                    {Array.from({ length: t.stars }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                    ))}
                  </div>
                  <span className="text-4xl leading-none text-primary-200 font-serif select-none group-hover:text-primary-300 transition-colors">&rdquo;</span>
                </div>
                <p className="text-slate-700 text-sm leading-relaxed flex-1">&ldquo;{t.body}&rdquo;</p>
                <div className="flex items-center gap-3 pt-2 border-t border-slate-200">
                  <div className="h-9 w-9 shrink-0 rounded-full bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                    {t.name.split(' ').map((n) => n[0]).join('')}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{t.name}</div>
                    <div className="text-xs text-slate-500">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Benefits / Trust ─────────────────────────────────── */}
      <section className="py-16 px-6 bg-slate-100 border-y border-slate-200">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
            {BENEFITS.map(({ icon: Icon, text }) => (
              <div key={text} className="group flex items-center gap-3">
                <div className="shrink-0 p-2 rounded-lg bg-white border border-slate-200 transition-all duration-300 group-hover:border-primary-300 group-hover:scale-110 shadow-sm">
                  <Icon className="h-5 w-5 text-primary-600" />
                </div>
                <span className="text-sm text-slate-700 font-medium">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-slate-600 text-lg">Everything you need to know before you start creating.</p>
          </div>

          <div className="space-y-4">
            {FAQS.map((faq) => (
              <details
                key={faq.q}
                className="group bg-slate-50 border border-slate-200 rounded-xl overflow-hidden transition-colors duration-300 hover:border-primary-300 open:border-primary-400 open:bg-white"
              >
                <summary className="flex items-center justify-between px-6 py-5 cursor-pointer list-none gap-4">
                  <span className="text-sm font-semibold text-slate-900">{faq.q}</span>
                  <ChevronDown className="h-5 w-5 text-slate-400 shrink-0 group-open:rotate-180 group-open:text-primary-600 transition-all duration-300" />
                </summary>
                <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-200 pt-4">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ────────────────────────────────────────── */}
      <section className="relative py-24 px-6 bg-gradient-to-b from-slate-50 to-primary-50/50 border-t border-slate-200 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[400px] bg-primary-300/20 rounded-full blur-[110px] pointer-events-none" />
        <div className="relative max-w-3xl mx-auto text-center">
          <div className="inline-flex p-4 rounded-2xl bg-white border border-primary-200 mb-6 shadow-md shadow-primary-900/10 animate-pulse-slow">
            <Sparkles className="h-8 w-8 text-primary-600" />
          </div>
          <h2 className="text-3xl md:text-5xl font-bold text-slate-900 mb-5 leading-tight">
            Your first 100 tokens are on us.
          </h2>
          <p className="text-slate-600 text-lg mb-8 max-w-xl mx-auto">
            Sign up in 30 seconds, no credit card needed. Start generating images, videos, and audio right away.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <button className="inline-flex items-center gap-2 bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-500 hover:to-primary-400 text-white font-bold px-10 py-4 rounded-xl text-base transition-all duration-300 shadow-lg shadow-primary-600/25 hover:shadow-xl hover:shadow-primary-600/35 hover:-translate-y-0.5">
                Create My Free Account <ArrowRight className="h-5 w-5" />
              </button>
            </Link>
            <Link href="/about">
              <button className="inline-flex items-center gap-2 text-slate-700 hover:text-slate-900 font-semibold px-8 py-4 rounded-xl text-base border border-slate-300 hover:border-primary-400 bg-white transition-all duration-300 hover:-translate-y-0.5">
                Learn About Us
              </button>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-6 text-sm text-slate-500">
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
