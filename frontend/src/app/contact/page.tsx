'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, MessageSquare, Clock, MapPin, Send, CheckCircle, Sparkles } from 'lucide-react';
import MarketingNav from '@/components/marketing/MarketingNav';
import MarketingFooter from '@/components/marketing/MarketingFooter';
import apiClient from '@/lib/apiClient';

const CONTACT_REASONS = [
  'General inquiry',
  'Billing & tokens',
  'Technical support',
  'Enterprise / API access',
  'Partnership opportunity',
  'Press & media',
  'Report a bug',
  'Other',
];

const CONTACT_INFO = [
  {
    icon: Mail,
    title: 'Email Us',
    detail: 'support@pikpook.com',
    note: 'Response within 24 hours',
    href: 'mailto:support@pikpook.com',
  },
  {
    icon: MessageSquare,
    title: 'Live Chat',
    detail: 'Available in the Dashboard',
    note: 'Mon–Fri, 9am–6pm IST',
    href: '/dashboard',
  },
  {
    icon: Clock,
    title: 'Response Time',
    detail: 'Under 24 hours',
    note: 'Usually much faster',
    href: null,
  },
  {
    icon: MapPin,
    title: 'Registered Office',
    detail: 'Bengaluru, India',
    note: 'Remote-first company',
    href: null,
  },
];

const FAQS = [
  { q: 'I lost my tokens — can you help?', a: 'Yes. Contact support with your account email and transaction ID. We investigate all token discrepancies within 24 hours.' },
  { q: 'How do I request a refund?', a: 'Email support@pikpook.com with your order ID. Unused token refunds are processed within 5 business days. See our Refund Policy for details.' },
  { q: 'Do you offer enterprise or bulk pricing?', a: 'Yes. We offer custom pricing for teams, agencies, and high-volume users. Select "Enterprise / API access" in the contact form.' },
  { q: 'Can I whitelist your email for support replies?', a: 'Add support@pikpook.com and noreply@pikpook.com to your contacts to ensure our replies land in your inbox, not spam.' },
];

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', reason: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      setError('Please fill in all required fields.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await apiClient.post('/api/contact', form);
      setSubmitted(true);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <MarketingNav />

      {/* Header */}
      <section className="py-20 px-6 text-center border-b border-slate-200 bg-gradient-to-b from-white to-slate-50">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">Contact Us</h1>
          <p className="text-slate-600 text-lg">
            Have a question, issue, or idea? We&apos;re a small team that actually reads and responds to every message.
          </p>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto grid md:grid-cols-5 gap-12">
          {/* Contact Info */}
          <div className="md:col-span-2 space-y-5">
            <h2 className="text-xl font-bold text-slate-900 mb-6">Get in Touch</h2>

            {CONTACT_INFO.map(({ icon: Icon, title, detail, note, href }) => (
              <div key={title} className="bg-white rounded-xl p-5 border border-slate-200 flex gap-4">
                <div className="shrink-0 p-2.5 bg-primary-50 rounded-lg h-fit">
                  <Icon className="h-5 w-5 text-primary-600" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900 mb-0.5">{title}</div>
                  {href ? (
                    <a href={href} className="text-sm text-primary-600 hover:text-primary-700 transition-colors">
                      {detail}
                    </a>
                  ) : (
                    <div className="text-sm text-slate-700">{detail}</div>
                  )}
                  <div className="text-xs text-slate-500 mt-0.5">{note}</div>
                </div>
              </div>
            ))}

            {/* Quick FAQ */}
            <div className="mt-8">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">Common Questions</h3>
              <div className="space-y-3">
                {FAQS.map((faq) => (
                  <details key={faq.q} className="group bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <summary className="px-4 py-3 text-sm text-slate-700 cursor-pointer list-none flex justify-between items-center gap-2">
                      {faq.q}
                      <span className="text-slate-500 shrink-0 group-open:rotate-45 transition-transform text-base">+</span>
                    </summary>
                    <div className="px-4 pb-3 text-xs text-slate-600 leading-relaxed border-t border-slate-200 pt-3">
                      {faq.a}
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="md:col-span-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-8">
              {submitted ? (
                <div className="text-center py-12">
                  <div className="inline-flex p-4 bg-green-50 rounded-2xl mb-4">
                    <CheckCircle className="h-10 w-10 text-green-600" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Message Received!</h3>
                  <p className="text-slate-600 mb-6">
                    Thanks, {form.name}. We&apos;ll reply to <span className="text-slate-900">{form.email}</span> within 24 hours.
                  </p>
                  <button
                    onClick={() => { setSubmitted(false); setForm({ name: '', email: '', reason: '', message: '' }); }}
                    className="text-sm text-primary-600 hover:text-primary-700 transition-colors"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <h2 className="text-xl font-bold text-slate-900 mb-2">Send a Message</h2>

                  {error && (
                    <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-lg">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-slate-600 mb-2">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="name"
                        name="name"
                        type="text"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Your name"
                        className="w-full bg-white border border-slate-200 rounded-lg px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-slate-600 mb-2">
                        Email Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder="you@example.com"
                        className="w-full bg-white border border-slate-200 rounded-lg px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reason" className="block text-sm font-medium text-slate-600 mb-2">
                      Reason for Contact
                    </label>
                    <select
                      id="reason"
                      name="reason"
                      value={form.reason}
                      onChange={handleChange}
                      className="w-full bg-white border border-slate-200 rounded-lg px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
                    >
                      <option value="">Select a reason...</option>
                      {CONTACT_REASONS.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="message" className="block text-sm font-medium text-slate-600 mb-2">
                      Message <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      rows={6}
                      value={form.message}
                      onChange={handleChange}
                      placeholder="Tell us how we can help you..."
                      className="w-full bg-white border border-slate-200 rounded-lg px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors resize-none"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl transition-all text-sm"
                  >
                    {loading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Send Message
                      </>
                    )}
                  </button>

                  <p className="text-xs text-slate-400 text-center">
                    By submitting, you agree to our{' '}
                    <Link href="/privacy" className="text-primary-600 hover:underline">Privacy Policy</Link>.
                    We never share your data with third parties.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-6 bg-gradient-to-b from-slate-50 to-primary-50/50 border-t border-slate-200">
        <div className="max-w-2xl mx-auto text-center">
          <Sparkles className="h-8 w-8 text-primary-600 mx-auto mb-3" />
          <h2 className="text-2xl font-bold text-slate-900 mb-3">New to PikPook?</h2>
          <p className="text-slate-600 mb-6 text-sm">Sign up free and get 100 tokens to explore everything we offer — no card required.</p>
          <Link href="/register">
            <button className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-semibold px-8 py-3 rounded-xl transition-all text-sm">
              Get Started Free
            </button>
          </Link>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
