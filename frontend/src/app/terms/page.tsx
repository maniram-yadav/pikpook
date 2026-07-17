import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import MarketingNav from '@/components/marketing/MarketingNav';
import MarketingFooter from '@/components/marketing/MarketingFooter';

export const metadata: Metadata = {
  title: 'Terms of Service — PikPook',
  description:
    'PikPook Terms of Service — the rules and conditions governing your use of the PikPook AI content generation platform.',
  alternates: { canonical: 'https://pikpook.com/terms' },
  robots: { index: true, follow: true },
};

const LAST_UPDATED = 'May 24, 2025';

const SECTIONS = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms',
    content: [
      'By accessing or using PikPook (the "Service") operated by PikPook Technologies Pvt. Ltd. ("PikPook," "we," "our," or "us"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to all of these Terms, do not use the Service.',
      'These Terms apply to all users, including visitors, registered users, and paid subscribers. We reserve the right to modify these Terms at any time. Continued use of the Service after changes are posted constitutes acceptance of the revised Terms. We will provide at least 14 days\' notice for material changes via email.',
    ],
  },
  {
    id: 'eligibility',
    title: '2. Eligibility',
    content: [
      'You must be at least 13 years old to use PikPook. Users between 13 and 18 years old require verifiable parental or guardian consent. By using the Service, you represent that you meet these age requirements.',
      'You must provide accurate and complete registration information and keep it up to date. You are responsible for maintaining the confidentiality of your account credentials and for all activity that occurs under your account.',
    ],
  },
  {
    id: 'accounts',
    title: '3. Accounts & Security',
    content: [
      'You are responsible for safeguarding your password and for any activity under your account, whether or not authorized by you. Notify us immediately at support@pikpook.com if you suspect unauthorized access.',
      'You may not share your account with others, create multiple free accounts to circumvent the free token limit, use automated scripts or bots to create accounts, or use another person\'s account without permission.',
      'We reserve the right to suspend or terminate accounts that violate these Terms, engage in fraudulent activity, or pose a security risk to the platform.',
    ],
  },
  {
    id: 'tokens-payments',
    title: '4. Tokens & Payments',
    content: [
      '**Token Economy:** PikPook uses a pay-as-you-go token system. Tokens are a digital credit used to pay for AI generation services within the platform. 1 token = $0.008 in generative compute cost. Token prices may change; we will notify users with 30 days\' advance notice.',
      '**Purchases:** Token packs are one-time purchases and are non-recurring. By making a purchase, you authorize us to charge your payment method for the selected amount. All prices are in USD unless otherwise stated.',
      '**No Expiry:** Purchased tokens do not expire and remain on your account indefinitely. Free trial tokens granted on signup have no expiry.',
      '**Refunds:** Unused tokens are eligible for a full refund within 30 days of purchase. See our Refund Policy for full details and conditions.',
      '**Failed Payments:** If a payment fails or is reversed (chargeback), we reserve the right to suspend your account and recover the value of tokens already consumed.',
      '**Taxes:** Prices exclude applicable taxes. You are responsible for any applicable GST, VAT, or sales tax in your jurisdiction.',
    ],
  },
  {
    id: 'acceptable-use',
    title: '5. Acceptable Use',
    content: [
      'You agree to use PikPook only for lawful purposes and in a manner consistent with these Terms. You may NOT use the Service to:',
      '**Prohibited Content:** Generate or distribute content that is sexually explicit involving minors (CSAM), depicts real people in non-consensual sexual or violent scenarios, constitutes defamation or deliberate disinformation targeting a real individual, promotes terrorism, genocide, or mass violence, violates any applicable laws or regulations, or infringes the intellectual property rights of third parties.',
      '**Platform Abuse:** Attempt to reverse-engineer, hack, or disrupt the Service; conduct denial-of-service attacks; scrape or crawl the platform without permission; resell PikPook API access without authorization; use the Service to develop a competing product that replicates PikPook\'s core functionality.',
      '**Misrepresentation:** Impersonate PikPook staff, other users, or any entity; create fake accounts; misrepresent the AI-generated nature of content where disclosure is required by law.',
      'We use automated and manual review to detect violations. Accounts found in violation will be suspended or terminated without refund.',
    ],
  },
  {
    id: 'content-ownership',
    title: '6. Content Ownership & License',
    content: [
      '**Your Content:** You retain ownership of the prompts you submit and the AI-generated outputs you create on PikPook, subject to the licenses granted below and the underlying AI model providers\' terms.',
      '**License to PikPook:** By using the Service, you grant PikPook a limited, non-exclusive, royalty-free license to store, process, and transmit your prompts and generated content solely for the purpose of providing and improving the Service. We do not use your specific prompts or outputs to train AI models without your explicit consent.',
      '**Commercial Rights:** You may use content generated on PikPook for commercial purposes, including in client work, products, advertising, and resale, subject to the terms of the underlying AI model provider (e.g., OpenAI\'s usage policy for DALL-E outputs).',
      '**Platform Content:** PikPook\'s interface, branding, documentation, and all non-user-generated content remain the exclusive property of PikPook Technologies Pvt. Ltd. and may not be reproduced without permission.',
    ],
  },
  {
    id: 'ai-providers',
    title: '7. Third-Party AI Providers',
    content: [
      'PikPook aggregates multiple AI model providers (OpenAI, Stability AI, Runway ML, Google, Black Forest Labs, ElevenLabs, etc.). Your use of specific models is also governed by each provider\'s terms of service and content policies.',
      'We are not responsible for the accuracy, quality, or appropriateness of AI-generated outputs. AI models can produce unexpected, inaccurate, or offensive content. You are responsible for reviewing and appropriately using any generated content.',
      'Provider availability, model capabilities, and pricing may change without notice. We will make reasonable efforts to notify users of significant model changes.',
    ],
  },
  {
    id: 'disclaimers',
    title: '8. Disclaimers',
    content: [
      'THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.',
      'We do not warrant that: (a) the Service will be uninterrupted, error-free, or secure; (b) any generated content will be accurate, appropriate, or free from errors; (c) results obtained from the Service will meet your requirements or expectations.',
      'AI-generated content may contain errors, inaccuracies, biases, or material that some find offensive. You use all generated content at your own discretion and risk.',
    ],
  },
  {
    id: 'limitation',
    title: '9. Limitation of Liability',
    content: [
      'TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, PIKPOOK AND ITS OFFICERS, DIRECTORS, EMPLOYEES, AGENTS, AND PARTNERS SHALL NOT BE LIABLE FOR: (A) ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES; (B) LOSS OF PROFITS, REVENUE, DATA, GOODWILL, OR BUSINESS OPPORTUNITIES; (C) DAMAGES ARISING FROM YOUR USE OR INABILITY TO USE THE SERVICE.',
      'Our total cumulative liability to you for all claims arising from or related to the Service shall not exceed the greater of: (a) the amount you paid to PikPook in the 12 months preceding the claim; or (b) USD $50.',
      'Some jurisdictions do not allow limitation of liability for certain damages. In those jurisdictions, our liability is limited to the maximum extent permitted by law.',
    ],
  },
  {
    id: 'indemnification',
    title: '10. Indemnification',
    content: [
      'You agree to indemnify, defend, and hold harmless PikPook and its affiliates, officers, directors, employees, and agents from any claims, liabilities, damages, losses, and expenses (including reasonable legal fees) arising out of or in any way connected with: (a) your use of the Service; (b) your violation of these Terms; (c) your violation of any third-party rights; or (d) any content you generate, publish, or distribute using the Service.',
    ],
  },
  {
    id: 'termination',
    title: '11. Termination',
    content: [
      'You may terminate your account at any time by visiting Settings > Delete Account, or by contacting support@pikpook.com. Upon termination, your access to the Service ends immediately and your generated content will be deleted within 30 days.',
      'We may suspend or terminate your account at our discretion if you violate these Terms, engage in fraudulent behavior, or if we are required to do so by law. In case of termination due to Terms violation, no refund will be issued for unused tokens.',
      'We reserve the right to discontinue the Service at any time with 60 days\' written notice to registered users. In such event, we will offer a pro-rated refund of unused purchased tokens.',
    ],
  },
  {
    id: 'governing-law',
    title: '12. Governing Law & Disputes',
    content: [
      'These Terms shall be governed by and construed in accordance with the laws of India, without regard to conflict of law principles.',
      'Any disputes arising from or relating to these Terms or the Service shall first be attempted to be resolved through good-faith negotiation. If unresolved after 30 days, disputes shall be submitted to binding arbitration in accordance with the Arbitration and Conciliation Act 2015, conducted in Bengaluru, Karnataka, India, in English.',
      'Nothing in this section prevents either party from seeking injunctive or other equitable relief in a competent court.',
    ],
  },
  {
    id: 'miscellaneous',
    title: '13. Miscellaneous',
    content: [
      '**Entire Agreement:** These Terms, together with our Privacy Policy and Refund Policy, constitute the entire agreement between you and PikPook regarding the Service.',
      '**Severability:** If any provision of these Terms is found unenforceable, that provision shall be modified to the minimum extent necessary or severed, and the remaining provisions shall continue in full force.',
      '**No Waiver:** Failure by PikPook to enforce any provision of these Terms shall not constitute a waiver of future enforcement of that or any other provision.',
      '**Assignment:** You may not assign your rights or obligations under these Terms without our prior written consent. PikPook may assign these Terms freely.',
      '**Force Majeure:** Neither party shall be liable for delays or failures caused by circumstances beyond their reasonable control, including natural disasters, government actions, or third-party service failures.',
    ],
  },
  {
    id: 'contact-legal',
    title: '14. Contact',
    content: [
      'For legal inquiries or to report Terms violations, contact: legal@pikpook.com',
      'For general support: support@pikpook.com',
      'PikPook Technologies Pvt. Ltd., Bengaluru, Karnataka, India.',
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <MarketingNav />

      <section className="py-16 px-6 border-b border-slate-200 bg-white">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-primary-50 rounded-lg">
              <FileText className="h-6 w-6 text-primary-600" />
            </div>
            <span className="text-sm text-slate-500">Last Updated: {LAST_UPDATED}</span>
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-4">Terms of Service</h1>
          <p className="text-slate-600 leading-relaxed">
            Please read these Terms carefully before using PikPook. They set out your rights, our obligations,
            what you can and cannot do with our platform, and how we handle disputes.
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
              Questions about our Terms?{' '}
              <Link href="/contact" className="text-primary-600 hover:text-primary-700 transition-colors">
                Contact us
              </Link>{' '}
              or email{' '}
              <a href="mailto:legal@pikpook.com" className="text-primary-600 hover:text-primary-700 transition-colors">
                legal@pikpook.com
              </a>
              . Also see our{' '}
              <Link href="/privacy" className="text-primary-600 hover:text-primary-700">Privacy Policy</Link>{' '}
              and{' '}
              <Link href="/refunds" className="text-primary-600 hover:text-primary-700">Refund Policy</Link>.
            </p>
          </div>
        </article>
      </div>

      <MarketingFooter />
    </div>
  );
}
