'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Sparkles, Menu, X, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const navLinks = [
  { label: 'Features', href: '/#features' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export default function MarketingNav() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 bg-gradient-to-r from-cyan-700 via-purple-600 to-pink-500 text-white backdrop-blur-md border-b border-dark-600">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="relative">
              <Sparkles className="h-7 w-7 text-primary-500 group-hover:text-primary-400 transition-colors" />
              <div className="absolute inset-0 blur-md bg-primary-500/30 group-hover:bg-primary-400/40 transition-colors rounded-full" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">PikPook</span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm text-dark-100 hover:text-blue hover:underline transition-colors font-medium"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm" className='text-black'>Log </Button>
            </Link>
            <Link href="/register">
              <Button size="sm" className="bg-primary-600 hover:bg-primary-500 shadow-lg shadow-primary-900/30">
                Get Started Free
              </Button>
            </Link>
          </div>

          <button
            className="md:hidden text-dark-100 hover:text-white transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden pt-4 pb-2 border-t border-dark-600 mt-4 flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm text-dark-100 hover:text-black hover:bg-dark-700 px-3 py-3 rounded-lg transition-colors font-medium"
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <div className="flex flex-col gap-2 pt-3 mt-1 border-t border-dark-600">
              <Link href="/login" onClick={() => setMobileOpen(false)}>
                <Button variant="ghost" size="sm" className="w-full">Log In</Button>
              </Link>
              <Link href="/register" onClick={() => setMobileOpen(false)}>
                <Button size="sm" className="w-full">Get Started Free</Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
