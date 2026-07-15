import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import AuthProvider from '@/providers/AuthProvider';
import QueryProvider from '@/providers/QueryProvider';
import ToastProvider from '@/providers/ToastProvider';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  metadataBase: new URL('https://pikpook.com'),
  title: {
    default: 'PikPook — AI Image, Video & Audio Generator',
    template: '%s | PikPook',
  },
  description:
    'Generate stunning AI images, videos, and audio with DALL-E 3, Stable Diffusion, Flux Pro, Runway, ElevenLabs & more. Pay-as-you-go tokens. Start free today.',
  keywords: [
    'AI image generator',
    'text to image AI',
    'AI video generator',
    'text to video',
    'AI audio generator',
    'DALL-E 3',
    'Stable Diffusion',
    'Flux Pro',
    'Runway AI',
    'ElevenLabs',
    'style transfer',
    'AI art generator',
    'AI content creation',
    'PikPook',
  ],
  authors: [{ name: 'PikPook Technologies', url: 'https://pikpook.com' }],
  creator: 'PikPook Technologies',
  publisher: 'PikPook Technologies Pvt. Ltd.',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://pikpook.com',
    siteName: 'PikPook',
    title: 'PikPook — AI Image, Video & Audio Generator',
    description:
      'Generate stunning AI images, videos, and audio with the world\'s top AI models. Pay-as-you-go. Start free.',
  },
  twitter: {
    card: 'summary_large_image',
    site: '@pikpook',
    creator: '@pikpook',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'pikpook-google-site-verification',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-dark-900 text-dark-50 antialiased`}>
        <AuthProvider>
          <QueryProvider>
            <ToastProvider>
              {children}
            </ToastProvider>
          </QueryProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
