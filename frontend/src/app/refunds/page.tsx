import type { Metadata } from 'next';
import Link from 'next/link';
import { RefreshCw, CheckCircle, XCircle, AlertCircle, Clock } from 'lucide-react';
import MarketingNav from '@/components/marketing/MarketingNav';
import MarketingFooter from '@/components/marketing/MarketingFooter';

export const metadata: Metadata = {
  title: 'Refund Policy — PikPook',
  description:
    'PikPook Refund Policy — clear, fair rules for refunds on unused tokens. 30-day refund window with no questions asked for eligible purchases.',
  alternates: { canonical: 'https://pikpook.com/refunds' },
  robots: { index: true, follow: true },
};

const LAST_UPDATED = 'May 24, 2025';

const ELIGIBLE = [
  'Purchased tokens that remain completely unused at the time of the refund request',
  'Requests submitted within 30 days of the original purchase date',
  'Valid payment method on file (original payment method must not be cancelled or expired)',
  'Account in good standing (no active Terms of Service violations)',
];

const NOT_ELIGIBLE = [
  'Tokens that have been partially or fully consumed by generation jobs',
  'Free trial tokens granted on account creation (non-refundable as they were not purchased)',
  'Requests submitted more than 30 days after the original purchase date',
  'Duplicate purchases that were refunded in a previous request',
  'Accounts terminated due to Terms of Service violations',
  'Purchases made through third-party resellers (contact the reseller directly)',
];

const PROCESS_STEPS = [
  {
    icon: Clock,
    title: 'Submit Request',
    body: 'Email support@pikpook.com with subject "Refund Request" and include your registered email, order/transaction ID, and reason for the refund.',
  },
  {
    icon: CheckCircle,
    title: 'Review (1–2 Business Days)',
    body: 'Our team reviews your request and verifies token usage, purchase date, and eligibility. We will notify you by email.',
  },
  {
    icon: RefreshCw,
    title: 'Processing (3–5 Business Days)',
    body: 'Approved refunds are processed to your original payment method. Bank processing times may add 3–10 additional business days depending on your bank.',
  },
];

const SECTIONS = [
  {
    id: 'overview',
    title: '1. Overview',
    content: [
      'At PikPook, we stand behind the quality of our platform. If you are unhappy with your purchase for any reason, we offer a straightforward refund policy for unused tokens.',
      'This policy applies to all direct purchases of token packs made through pikpook.com. It does not apply to free trial tokens or purchases made through third-party resellers.',
    ],
  },
  {
    id: 'window',
    title: '2. Refund Window',
    content: [
      'You may request a refund for unused purchased tokens within **30 calendar days** of the original purchase date.',
      'The refund window begins on the date the purchase is confirmed and tokens are credited to your account — not from the date of first use.',
    ],
  },
  {
    id: 'partial',
    title: '3. Partial Refunds',
    content: [
      'If you have used some but not all of your purchased tokens, you may be eligible for a **partial refund** for the unused portion.',
      'Partial refund amount = (unused tokens / total purchased tokens) × purchase price.',
      'Example: You purchased the Pro pack ($30) for 4,500 tokens (+ 500 bonus = 5,000 total). You used 2,000 tokens. Unused purchased tokens = 2,500 out of 4,500. Partial refund = (2,500 / 4,500) × $30 = **$16.67**.',
      'Bonus tokens are not included in the refund calculation. Refunds cover only the tokens you paid for, not bonus tokens.',
    ],
  },
  {
    id: 'technical',
    title: '4. Technical & Service Failures',
    content: [
      'If tokens were deducted due to a technical error on our side (e.g., a generation job failed but tokens were still consumed), we will credit those tokens back to your account within 48 hours upon verification.',
      'To report a technical token loss, contact support@pikpook.com with your account email, generation job ID, and a description of what occurred. Include a screenshot if possible.',
      'We do not refund for subjective dissatisfaction with AI-generated output quality, as the creative output of AI models is inherently variable. We recommend using the free token allocation and lower-cost models to test output quality before larger purchases.',
    ],
  },
  {
    id: 'how-to-request',
    title: '5. How to Request a Refund',
    content: [
      'Email **support@pikpook.com** with the subject line "Refund Request" and include:',
      '• Your registered email address',
      '• Your order/transaction ID (found in your wallet transaction history)',
      '• The reason for your refund request (optional but helpful)',
      'We will acknowledge your request within 1 business day and provide a decision within 2 business days.',
    ],
  },
  {
    id: 'processing',
    title: '6. Processing Time',
    content: [
      'Once a refund is approved, we process it within **3–5 business days** to your original payment method.',
      '**Credit/Debit Card:** 5–10 business days to appear on your statement (varies by bank).',
      '**UPI / Net Banking:** 3–5 business days.',
      '**Razorpay Wallet:** 1–2 business days.',
      'If you have not received your refund after 10 business days of approval, contact your bank first. If the issue persists, reach out to support@pikpook.com.',
    ],
  },
  {
    id: 'currency',
    title: '7. Currency & Conversion',
    content: [
      'Refunds are issued in the same currency as the original purchase. If your card was charged in a currency other than USD (due to automatic currency conversion), you will be refunded in your local currency at the exchange rate applied at the time of the original transaction.',
      'PikPook is not responsible for any currency exchange losses between the purchase date and the refund date.',
    ],
  },
  {
    id: 'chargebacks',
    title: '8. Chargebacks & Disputes',
    content: [
      'We strongly encourage you to contact us before initiating a chargeback with your bank. Chargebacks are costly and slow for everyone, and we are committed to resolving all legitimate issues quickly.',
      'If a chargeback is filed while a refund request is pending, we may cancel the refund process and respond directly to the chargeback through the payment provider.',
      'Fraudulent chargebacks (e.g., for tokens already consumed) will result in immediate account suspension and recovery proceedings.',
    ],
  },
  {
    id: 'exceptions',
    title: '9. Non-Refundable Situations',
    content: [
      'The following are NOT eligible for refunds:',
      '• Free trial tokens (100 tokens granted on signup)',
      '• Tokens consumed by generation jobs (whether or not you were satisfied with the output)',
      '• Purchases older than 30 days',
      '• Accounts suspended for Terms of Service violations',
      '• Enterprise/custom pricing arrangements unless specified in the enterprise contract',
    ],
  },
  {
    id: 'changes',
    title: '10. Changes to This Policy',
    content: [
      'We may update this Refund Policy from time to time. Changes will be posted on this page with an updated "Last Updated" date. Material changes will be communicated to registered users by email with at least 14 days\' notice.',
      'Purchases made before a policy change are governed by the policy in effect at the time of purchase.',
    ],
  },
  {
    id: 'contact-refunds',
    title: '11. Contact',
    content: [
      'For refund requests and billing questions: support@pikpook.com',
      'Business hours: Monday–Friday, 9:00 AM – 6:00 PM IST',
      'We aim to respond to all inquiries within 24 hours on business days.',
    ],
  },
];

export default function RefundsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <MarketingNav />

      {/* Header */}
      <section className="py-16 px-6 border-b border-slate-200 bg-white">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-primary-50 rounded-lg">
              <RefreshCw className="h-6 w-6 text-primary-600" />
            </div>
            <span className="text-sm text-slate-500">Last Updated: {LAST_UPDATED}</span>
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-4">Refund Policy</h1>
          <p className="text-slate-600 leading-relaxed">
            We believe in being fair. If PikPook didn&apos;t work out for you, here&apos;s everything you need to know
            about getting your money back — quickly and without hassle.
          </p>
        </div>
      </section>

      {/* Quick Summary */}
      <section className="py-12 px-6 border-b border-slate-200 bg-slate-50">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-lg font-bold text-slate-900 mb-6 text-center">Summary at a Glance</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PROCESS_STEPS.map(({ icon: Icon, title, body }) => (
              <div key={title} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-3">
                <div className="inline-flex p-2.5 bg-primary-50 rounded-lg w-fit">
                  <Icon className="h-5 w-5 text-primary-600" />
                </div>
                <div className="font-semibold text-slate-900 text-sm">{title}</div>
                <div className="text-xs text-slate-600 leading-relaxed">{body}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Eligible / Not Eligible */}
      <section className="py-12 px-6 border-b border-slate-200">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-6">
          <div className="bg-green-50 border border-green-200 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <h3 className="font-bold text-slate-900">Eligible for Refund</h3>
            </div>
            <ul className="space-y-2">
              {ELIGIBLE.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                  <CheckCircle className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-red-50 border border-red-200 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <XCircle className="h-5 w-5 text-red-600" />
              <h3 className="font-bold text-slate-900">Not Eligible for Refund</h3>
            </div>
            <ul className="space-y-2">
              {NOT_ELIGIBLE.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                  <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Full policy */}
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

          <div className="bg-primary-50 border border-primary-200 rounded-xl p-6 flex gap-4">
            <AlertCircle className="h-5 w-5 text-primary-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-slate-900 mb-1">Need a refund?</div>
              <p className="text-sm text-slate-600">
                Email{' '}
                <a href="mailto:support@pikpook.com" className="text-primary-600 hover:text-primary-700 transition-colors">
                  support@pikpook.com
                </a>{' '}
                with subject "Refund Request" and your transaction ID. Or{' '}
                <Link href="/contact" className="text-primary-600 hover:text-primary-700 transition-colors">
                  use our contact form
                </Link>
                .
              </p>
            </div>
          </div>
        </article>
      </div>

      <MarketingFooter />
    </div>
  );
}
