import type { Metadata } from 'next';
import Link from 'next/link';
import { Shield } from 'lucide-react';
import MarketingNav from '@/components/marketing/MarketingNav';
import MarketingFooter from '@/components/marketing/MarketingFooter';

export const metadata: Metadata = {
  title: 'Privacy Policy — PikPook',
  description:
    'PikPook Privacy Policy — learn how we collect, use, and protect your personal data. We are committed to transparency and your right to privacy.',
  alternates: { canonical: 'https://pikpook.com/privacy' },
  robots: { index: true, follow: true },
};

const LAST_UPDATED = 'May 24, 2025';

const SECTIONS = [
  {
    id: 'overview',
    title: '1. Overview',
    content: [
      'PikPook ("we," "our," or "us") operates the PikPook platform accessible at pikpook.com (the "Service"). This Privacy Policy explains how we collect, use, disclose, and protect your personal information when you use our Service.',
      'By using PikPook, you agree to the collection and use of information in accordance with this Policy. If you disagree with any part of this Policy, please discontinue use of our Service.',
      'We are committed to GDPR compliance (for EU/EEA users), the Information Technology Act 2000 (for Indian users), and applicable data protection laws in all jurisdictions we serve.',
    ],
  },
  {
    id: 'what-we-collect',
    title: '2. Information We Collect',
    content: [
      '**Account Information:** When you create an account, we collect your name, email address, and password (stored as a secure hash). If you sign in via Google or GitHub OAuth, we receive your name, email, and profile picture from those providers.',
      '**Payment Information:** When you purchase token packs, payment is processed by Stripe or Razorpay. We receive a transaction confirmation and your billing country but never store your full card number, CVV, or bank account details.',
      '**Usage Data:** We log API requests, generation history (prompts, model used, settings, output metadata), token balance changes, and feature interactions. This data is used to operate the Service, detect abuse, and improve quality.',
      '**Generation Content:** Prompts you submit and AI outputs generated are temporarily stored to enable your gallery and download features. You control deletion of your generated content.',
      '**Technical Data:** IP address, browser type, operating system, device identifiers, page views, session duration, and referral URLs. Collected automatically via server logs and cookies.',
      '**Communications:** If you contact our support team or submit feedback, we retain your messages and our replies.',
    ],
  },
  {
    id: 'how-we-use',
    title: '3. How We Use Your Information',
    content: [
      '**Service Operation:** To authenticate your account, process purchases, credit tokens, queue and process AI generation jobs, deliver results to your gallery, and maintain your transaction history.',
      '**Quality & Safety:** To detect and prevent fraud, abuse, and violations of our Terms of Service; to identify and filter prohibited content types; to ensure platform stability and performance.',
      '**Improvement:** To analyze aggregate usage patterns, identify popular features, troubleshoot issues, and guide product development decisions. We use anonymized, aggregated data for this purpose.',
      '**Communications:** To send you account-related notifications (email verification, password resets, purchase confirmations, generation completion alerts). Marketing emails require your explicit opt-in and can be withdrawn at any time.',
      '**Legal Obligations:** To comply with applicable laws, respond to lawful requests from government authorities, and enforce our Terms of Service.',
    ],
  },
  {
    id: 'cookies',
    title: '4. Cookies & Tracking',
    content: [
      '**Essential Cookies:** Required for authentication (JWT session tokens) and security (CSRF protection). Cannot be disabled without breaking login functionality.',
      '**Analytics Cookies:** We use privacy-first analytics (no third-party ad trackers) to understand aggregate usage. These can be disabled via our cookie banner without affecting core functionality.',
      '**No Ad Tracking:** We do not use Facebook Pixel, Google Ads conversion tracking, or any third-party advertising cookies. We do not sell your browsing data or behavioral profiles.',
      'You can manage cookie preferences through your browser settings or our in-app cookie consent banner.',
    ],
  },
  {
    id: 'sharing',
    title: '5. Data Sharing & Third Parties',
    content: [
      '**AI Model Providers:** When you generate content, your prompt and settings are transmitted to the relevant AI provider (OpenAI, Stability AI, Runway ML, etc.) to process your request. Each provider handles data under their own privacy policy. We transmit only what is necessary to fulfill the generation request.',
      '**Payment Processors:** Transaction details are shared with Stripe and/or Razorpay to process payments. We never receive or store your full card details.',
      '**Cloud Infrastructure:** We use AWS for file storage (S3) and compute. Files at rest are encrypted using AES-256.',
      '**We Do NOT Sell Your Data:** We do not sell, rent, or trade your personal information or usage data to any third party for advertising, marketing, or analytics purposes.',
      '**Legal Disclosure:** We may disclose your information if required to do so by law, court order, or government request, or to protect the rights, property, or safety of PikPook, our users, or the public.',
    ],
  },
  {
    id: 'data-retention',
    title: '6. Data Retention',
    content: [
      '**Account Data:** Retained for the duration of your account. Upon account deletion, your personal data is deleted within 30 days, except where retention is required by law.',
      '**Generated Content:** Stored for 90 days after generation. You can delete individual images, videos, or audio files at any time from your Gallery.',
      '**Transaction Records:** Retained for 7 years as required by financial regulations (GST/IT Act compliance in India; similar in other jurisdictions).',
      '**Log Data:** Server logs containing IP addresses and request metadata are retained for 90 days for security and debugging purposes, then permanently deleted.',
    ],
  },
  {
    id: 'security',
    title: '7. Security',
    content: [
      'We implement industry-standard security measures including: TLS 1.3 encryption for all data in transit; AES-256 encryption for data at rest on AWS S3; bcrypt hashing for passwords; JWT tokens with short expiry and secure refresh flows; rate limiting and IP-based abuse detection; regular security audits.',
      'No method of transmission over the internet is 100% secure. While we strive to protect your information, we cannot guarantee absolute security and are not liable for unauthorized access beyond our reasonable control.',
    ],
  },
  {
    id: 'your-rights',
    title: '8. Your Rights',
    content: [
      '**Access:** You may request a copy of all personal data we hold about you.',
      '**Correction:** You may update or correct your account information at any time via Settings.',
      '**Deletion:** You may delete your account and all associated data. Some data may be retained for legal compliance (e.g., transaction records).',
      '**Portability:** You may request an export of your generated content and account data in machine-readable format.',
      '**Opt-Out:** You may opt out of marketing emails at any time via the unsubscribe link in any email, or via your account Settings.',
      '**GDPR Rights (EU/EEA users):** Right to object to processing, right to restrict processing, right to lodge a complaint with your local data protection authority.',
      'To exercise any of these rights, email us at privacy@pikpook.com. We respond to all requests within 30 days.',
    ],
  },
  {
    id: 'childrens',
    title: "9. Children's Privacy",
    content: [
      'PikPook is not directed to individuals under the age of 13. We do not knowingly collect personal information from children under 13. If you are a parent or guardian and believe your child has provided us with personal information, please contact us immediately at privacy@pikpook.com so we can delete the information.',
      'Users between 13 and 18 years of age may use PikPook only with verifiable parental or guardian consent.',
    ],
  },
  {
    id: 'international',
    title: '10. International Transfers',
    content: [
      'PikPook is operated from India and uses cloud infrastructure (AWS) with regions in the US, EU, and Asia. By using our Service, you consent to the transfer of your data to these regions.',
      'For EU/EEA users, we ensure appropriate safeguards are in place for international transfers in accordance with GDPR Chapter V, including Standard Contractual Clauses where applicable.',
    ],
  },
  {
    id: 'changes',
    title: '11. Changes to This Policy',
    content: [
      'We may update this Privacy Policy from time to time. We will notify you of significant changes by email (to your registered address) and by displaying a notice on our platform at least 14 days before changes take effect.',
      'The "Last Updated" date at the top of this Policy reflects the most recent revision. Continued use of the Service after changes take effect constitutes acceptance of the updated Policy.',
    ],
  },
  {
    id: 'contact',
    title: '12. Contact',
    content: [
      'For privacy-related inquiries, data requests, or complaints, contact our Privacy Officer at: privacy@pikpook.com.',
      'For general support: support@pikpook.com.',
      'Registered address: PikPook Technologies Pvt. Ltd., Bengaluru, Karnataka, India.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <MarketingNav />

      <section className="py-16 px-6 border-b border-slate-200 bg-white">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-primary-50 rounded-lg">
              <Shield className="h-6 w-6 text-primary-600" />
            </div>
            <span className="text-sm text-slate-500">Last Updated: {LAST_UPDATED}</span>
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-4">Privacy Policy</h1>
          <p className="text-slate-600 leading-relaxed">
            Your privacy matters to us. This policy explains in plain language what data we collect, why we collect it, how we use it,
            and what controls you have over it. We&apos;ve tried to avoid legal jargon wherever possible.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-16 flex gap-12 w-full">
        {/* Sidebar TOC */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-24 bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Contents</div>
            <nav className="space-y-1">
              {SECTIONS.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="block text-sm text-slate-600 hover:text-slate-900 py-1.5 px-2 rounded hover:bg-slate-50 transition-colors"
                >
                  {s.title}
                </a>
              ))}
            </nav>
          </div>
        </aside>

        {/* Content */}
        <article className="flex-1 max-w-3xl space-y-12">
          {SECTIONS.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900 mb-4 pb-2 border-b border-slate-200">{section.title}</h2>
              <div className="space-y-4">
                {section.content.map((para, i) => {
                  const parts = para.split(/\*\*(.*?)\*\*/g);
                  return (
                    <p key={i} className="text-sm text-slate-600 leading-relaxed">
                      {parts.map((part, j) =>
                        j % 2 === 1 ? (
                          <strong key={j} className="text-slate-900 font-semibold">{part}</strong>
                        ) : (
                          part
                        )
                      )}
                    </p>
                  );
                })}
              </div>
            </section>
          ))}

          <div className="bg-white border border-slate-200 rounded-xl p-6 mt-8">
            <p className="text-sm text-slate-600">
              Questions about this policy?{' '}
              <Link href="/contact" className="text-primary-600 hover:text-primary-700 transition-colors">
                Contact us
              </Link>{' '}
              or email{' '}
              <a href="mailto:privacy@pikpook.com" className="text-primary-600 hover:text-primary-700 transition-colors">
                privacy@pikpook.com
              </a>
              .
            </p>
          </div>
        </article>
      </div>

      <MarketingFooter />
    </div>
  );
}
