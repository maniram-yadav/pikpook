import type { Metadata } from 'next';
import Link from 'next/link';
import { Sparkles, Target, Heart, Globe, Users, Zap, Shield, ArrowRight } from 'lucide-react';
import MarketingNav from '@/components/marketing/MarketingNav';
import MarketingFooter from '@/components/marketing/MarketingFooter';

export const metadata: Metadata = {
  title: 'About Us — PikPook AI Content Generator',
  description:
    'Learn about PikPook — the team, mission, and vision behind the all-in-one AI image, video, and audio creation platform. Built for creators, by creators.',
  openGraph: {
    title: 'About PikPook — Our Mission, Team & Story',
    description: 'Building the world\'s most accessible AI content creation platform.',
    type: 'website',
  },
  alternates: { canonical: 'https://pikpook.com/about' },
};

const VALUES = [
  {
    icon: Target,
    title: 'Creator-First',
    description:
      'Every product decision starts with one question: does this make a creator\'s life better? We build for storytellers, artists, marketers, and makers — not for enterprise committees.',
  },
  {
    icon: Shield,
    title: 'Transparent & Fair',
    description:
      'No hidden fees. No lock-in. No dark patterns. We charge fair prices, give you full content ownership, and tell you exactly what your money buys.',
  },
  {
    icon: Zap,
    title: 'Speed & Quality',
    description:
      'We obsess over generation speed and output quality. Our infrastructure runs on GPU clusters purpose-built for AI inference so your creations arrive fast and look stunning.',
  },
  {
    icon: Globe,
    title: 'Globally Accessible',
    description:
      'Creative tools should not be reserved for the wealthy or the well-connected. We support local payment methods, multi-currency pricing, and serve creators from 150+ countries.',
  },
  {
    icon: Heart,
    title: 'Community Driven',
    description:
      'We listen to our community. Feature roadmap votes, beta programs, Discord feedback, and direct founder access — because the best product decisions come from actual users.',
  },
  {
    icon: Users,
    title: 'Inclusive by Design',
    description:
      'Our interface is designed to be intuitive for a first-time creator and powerful enough for a professional studio. No PhD in AI required.',
  },
];

const MILESTONES = [
  { year: '2023', title: 'Founded', body: 'PikPook started as a weekend project — a single DALL-E 2 wrapper with a clean interface. Within 30 days it had 1,000 users and we knew we were onto something.' },
  { year: '2024 Q1', title: 'Multi-Model Launch', body: 'We integrated Stable Diffusion, Midjourney-style presets, and style transfer. Token economy launched. 10,000 registered users.' },
  { year: '2024 Q3', title: 'Video & Audio', body: 'Added Runway Gen-2, OpenAI TTS, and ElevenLabs. The platform became a true all-in-one studio. 50,000 users milestone.' },
  { year: '2025 Q1', title: 'Next Generation Models', body: 'Integrated DALL-E 3, Flux Pro, Google Veo 3, Kling AI, and Google TTS. Over 2 million creations generated on the platform.' },
  { year: '2025', title: 'What\'s Next', body: 'Real-time collaboration, team workspaces, API access, and deeper model integrations. We\'re just getting started.' },
];

const TEAM = [
  {
    name: 'Arjun Mehta',
    role: 'Co-Founder & CEO',
    bio: 'Previously a product lead at a top-tier design agency. Obsessed with making professional creative tools accessible to everyone.',
    initials: 'AM',
    color: 'bg-blue-600',
  },
  {
    name: 'Sanya Kapoor',
    role: 'Co-Founder & CTO',
    bio: '10+ years in machine learning and distributed systems. Led AI infrastructure teams at two unicorn startups before PikPook.',
    initials: 'SK',
    color: 'bg-purple-600',
  },
  {
    name: 'Daniel Osei',
    role: 'Head of Design',
    bio: 'Award-winning UX designer who believes complex technology should feel simple and delightful. Previously at Figma and Canva.',
    initials: 'DO',
    color: 'bg-orange-600',
  },
  {
    name: 'Priya Nair',
    role: 'Head of Growth',
    bio: 'Growth marketer who scaled two B2C SaaS products from 0 to 100K users. Passionate about creator economy and community building.',
    initials: 'PN',
    color: 'bg-green-600',
  },
  {
    name: 'Takeshi Mori',
    role: 'Lead AI Engineer',
    bio: 'Specialist in generative AI model orchestration and GPU inference optimization. Published researcher in computer vision.',
    initials: 'TM',
    color: 'bg-pink-600',
  },
  {
    name: 'Amara Diallo',
    role: 'Head of Customer Success',
    bio: 'Passionate about ensuring every creator gets the most out of PikPook. Community manager and creator herself with 200K+ followers.',
    initials: 'AD',
    color: 'bg-teal-600',
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <MarketingNav />

      {/* Hero */}
      <section className="py-24 px-6 text-center border-b border-slate-200 bg-gradient-to-b from-white to-slate-50">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary-50 border border-primary-200 text-primary-700 text-sm font-medium px-4 py-1.5 rounded-full mb-8">
            <Heart className="h-4 w-4" />
            Built by creators, for creators
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6 leading-tight">
            We&apos;re on a mission to make professional AI content creation
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-purple-600"> accessible to everyone.</span>
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
            PikPook was built out of frustration. We were tired of paying for five separate AI tools, juggling API keys, and
            still getting mediocre results. So we built the platform we wished existed.
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="py-14 px-6 border-b border-slate-200 bg-white">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { value: '2M+', label: 'Creations Generated' },
            { value: '50K+', label: 'Creators Worldwide' },
            { value: '150+', label: 'Countries Served' },
            { value: '15+', label: 'AI Models Integrated' },
          ].map(({ value, label }) => (
            <div key={label}>
              <div className="text-3xl font-bold text-slate-900 mb-1">{value}</div>
              <div className="text-sm text-slate-500">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Our Story */}
      <section className="py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 mb-8">Our Story</h2>
          <div className="space-y-5 text-slate-600 leading-relaxed">
            <p>
              PikPook began as a weekend hack in late 2023. Our founders — a product designer and an AI engineer — were
              both frustrated by the same problem: the AI content creation landscape was fragmented, expensive, and
              unnecessarily technical.
            </p>
            <p>
              To generate an image, you needed a Midjourney subscription. For video, you needed a Runway account. For voiceovers,
              ElevenLabs. For upscaling, another tool. Each had their own pricing, UI, and learning curve. And none of them worked
              well together.
            </p>
            <p>
              We spent a weekend building a single interface that connected to DALL-E 2, applied styles, and let you download
              your creation immediately. We posted it on Reddit and woke up to 1,000 signups. That was our answer.
            </p>
            <p>
              Today, PikPook integrates over 15 world-class AI models for image, video, and audio generation. We process
              millions of creations every month for designers, filmmakers, authors, marketers, game developers, and curious
              minds from over 150 countries.
            </p>
            <p>
              We are still the same scrappy team who believes that the best creative technology should feel as simple as
              typing a sentence.
            </p>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-24 px-6 bg-white border-y border-slate-200">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">What We Stand For</h2>
            <p className="text-slate-600 max-w-xl mx-auto">Six principles that shape every decision we make — from pricing to product features.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {VALUES.map((v) => (
              <div key={v.title} className="bg-slate-50 rounded-2xl p-7 border border-slate-200">
                <div className="inline-flex p-3 rounded-xl bg-primary-50 mb-4">
                  <v.icon className="h-6 w-6 text-primary-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-3">{v.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{v.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 mb-14 text-center">Our Journey</h2>
          <div className="relative">
            <div className="absolute left-[19px] top-0 bottom-0 w-px bg-slate-200" />
            <div className="space-y-10">
              {MILESTONES.map((m, i) => (
                <div key={m.year} className="flex gap-6">
                  <div className="shrink-0 w-10 h-10 rounded-full bg-primary-50 border-2 border-primary-600 flex items-center justify-center z-10">
                    <div className="w-3 h-3 rounded-full bg-primary-500" />
                  </div>
                  <div className="pb-4">
                    <div className="text-xs font-bold text-primary-600 uppercase tracking-wider mb-1">{m.year}</div>
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">{m.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{m.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Team */}
      <section id="team" className="py-24 px-6 bg-white border-t border-slate-200">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Meet the Team</h2>
            <p className="text-slate-600 max-w-xl mx-auto">
              A small but mighty team of engineers, designers, and creators passionate about AI and the people who use it.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {TEAM.map((member) => (
              <div key={member.name} className="bg-slate-50 rounded-2xl p-7 border border-slate-200 flex flex-col gap-4">
                <div className={`w-14 h-14 rounded-2xl ${member.color} flex items-center justify-center text-white font-bold text-lg`}>
                  {member.initials}
                </div>
                <div>
                  <div className="font-semibold text-slate-900">{member.name}</div>
                  <div className="text-sm text-primary-600">{member.role}</div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{member.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Careers */}
      <section id="careers" className="py-24 px-6 border-t border-slate-200">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Join Our Team</h2>
          <p className="text-slate-600 mb-8 max-w-xl mx-auto leading-relaxed">
            We&apos;re a fully remote team building the future of AI-powered creativity. If you&apos;re passionate about AI,
            design, or helping creators — we&apos;d love to hear from you.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
            {[
              { title: 'Senior AI Engineer', type: 'Full-time · Remote' },
              { title: 'Product Designer', type: 'Full-time · Remote' },
              { title: 'Developer Advocate', type: 'Full-time · Remote' },
            ].map((job) => (
              <div key={job.title} className="bg-white border border-slate-200 rounded-xl p-5 text-left">
                <div className="font-semibold text-slate-900 mb-1">{job.title}</div>
                <div className="text-xs text-slate-500">{job.type}</div>
              </div>
            ))}
          </div>
          <Link href="/contact">
            <button className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-semibold px-8 py-4 rounded-xl transition-all">
              Send Your Application <ArrowRight className="h-5 w-5" />
            </button>
          </Link>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 bg-gradient-to-b from-slate-50 to-primary-50/50 border-t border-slate-200">
        <div className="max-w-2xl mx-auto text-center">
          <Sparkles className="h-10 w-10 text-primary-600 mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Ready to create something amazing?</h2>
          <p className="text-slate-600 mb-8">Start free. No credit card. 100 tokens on us.</p>
          <Link href="/register">
            <button className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-bold px-10 py-4 rounded-xl text-base transition-all shadow-xl shadow-primary-600/20">
              Start Creating Free <ArrowRight className="h-5 w-5" />
            </button>
          </Link>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
