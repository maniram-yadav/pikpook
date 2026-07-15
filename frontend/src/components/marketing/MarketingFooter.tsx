import Link from 'next/link';
import { Sparkles, Twitter, Github, Linkedin, Mail, Youtube } from 'lucide-react';

const footerLinks = {
  Product: [
    { label: 'Image Generator', href: '/#features' },
    { label: 'Video Generator', href: '/#features' },
    { label: 'Audio Generator', href: '/#features' },
    { label: 'Pricing', href: '/pricing' },
    { label: 'Dashboard', href: '/dashboard' },
  ],
  Company: [
    { label: 'About Us', href: '/about' },
    { label: 'Contact', href: '/contact' },
    { label: 'Careers', href: '/about#careers' },
  ],
  Legal: [
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Service', href: '/terms' },
    { label: 'Refund Policy', href: '/refunds' },
  ],
};

const socials = [
  { icon: Twitter, href: 'https://twitter.com/pikpook', label: 'Twitter / X' },
  { icon: Github, href: 'https://github.com/pikpook', label: 'GitHub' },
  { icon: Linkedin, href: 'https://linkedin.com/company/pikpook', label: 'LinkedIn' },
  { icon: Youtube, href: 'https://youtube.com/@pikpook', label: 'YouTube' },
  { icon: Mail, href: 'mailto:support@pikpook.com', label: 'Email' },
];

export default function MarketingFooter() {
  return (
    <footer className="bg-dark-800 border-t border-dark-600">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-10">
          <div className="col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <Sparkles className="h-7 w-7 text-primary-500" />
              <span className="text-xl font-bold text-white tracking-tight">PikPook</span>
            </Link>
            <p className="text-sm text-dark-200 mb-6 max-w-xs leading-relaxed">
              The all-in-one AI content studio. Generate images, videos, and audio using the world&apos;s most powerful AI models — no expertise required.
            </p>
            <div className="flex gap-4">
              {socials.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="text-dark-300 hover:text-primary-400 transition-colors"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>

          {Object.entries(footerLinks).map(([section, links]) => (
            <div key={section}>
              <h3 className="text-sm font-semibold text-white mb-4 uppercase tracking-wider">{section}</h3>
              <ul className="space-y-3">
                {links.map(({ label, href }) => (
                  <li key={label}>
                    <Link
                      href={href}
                      className="text-sm text-dark-200 hover:text-white transition-colors"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-8 border-t border-dark-600 flex flex-col md:flex-row items-center justify-between gap-4">
          <span className="text-sm text-dark-300">&copy; {new Date().getFullYear()} PikPook. All rights reserved.</span>
          <div className="flex gap-6 text-sm text-dark-300">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
            <Link href="/refunds" className="hover:text-white transition-colors">Refunds</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
