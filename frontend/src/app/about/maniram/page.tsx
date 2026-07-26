import type { Metadata } from 'next';
import MarketingNav from '@/components/marketing/MarketingNav';
import MarketingFooter from '@/components/marketing/MarketingFooter';
import AboutMe from '@/components/about/AboutMe';

export const metadata: Metadata = {
  title: 'About Me — Maniram Yadav | Fullstack & Gen AI Engineer',
  description:
    'Maniram Yadav — Fullstack Software engineer with 7+ years building microservices, event-driven architecture and Gen AI / LLM pipelines. Creator of PikPook.',
  openGraph: {
    title: 'About Me — Maniram Yadav',
    description: 'Fullstack Software engineer. Microservices, event-driven architecture, and Gen AI / LLM systems. Creator of PikPook.',
    type: 'website',
  },
  alternates: { canonical: 'https://pikpook.com/about' },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <MarketingNav />
      <AboutMe />
      <MarketingFooter />
    </div>
  );
}
