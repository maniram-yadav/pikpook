'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Sparkles, BookOpen, Palette, Coins } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const features = [
  {
    icon: Sparkles,
    title: 'Text to Image',
    description: 'Transform your ideas into stunning visuals with AI-powered image generation.',
  },
  {
    icon: BookOpen,
    title: 'Story Mode',
    description: 'Paste a story and AI generates scene-by-scene illustrations automatically.',
  },
  {
    icon: Palette,
    title: 'Style Transfer',
    description: 'Upload any image and transform it into different artistic styles.',
  },
  {
    icon: Coins,
    title: 'Token Economy',
    description: 'Pay-as-you-go with tokens. Top up your wallet and generate on demand.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-dark-600">
        <div className="flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-primary-500" />
          <span className="text-xl font-bold">AI Image Generator</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login">
            <Button variant="ghost" size="sm">Log in</Button>
          </Link>
          <Link href="/register">
            <Button size="sm">Get Started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20">
        <motion.h1
          className="text-5xl md:text-6xl font-bold max-w-3xl leading-tight"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          Create Stunning Images with{' '}
          <span className="text-primary-500">AI</span>
        </motion.h1>
        <motion.p
          className="mt-6 text-lg text-dark-200 max-w-xl"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          Generate, enhance, and transform images using state-of-the-art AI models.
          Choose from DALL-E, Stable Diffusion, and more.
        </motion.p>
        <motion.div
          className="mt-8 flex gap-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Link href="/register">
            <Button size="lg">Start Generating</Button>
          </Link>
          <Link href="/login">
            <Button variant="outline" size="lg">Sign In</Button>
          </Link>
        </motion.div>
      </section>

      {/* Features */}
      <section className="px-6 py-16 border-t border-dark-600">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              className="bg-dark-700 rounded-xl p-6 border border-dark-500"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 * i }}
            >
              <feature.icon className="h-8 w-8 text-primary-500 mb-3" />
              <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
              <p className="text-sm text-dark-200">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-6 text-center text-sm text-dark-300 border-t border-dark-600">
        AI Image Generator &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
}
