'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { MailCheck } from 'lucide-react';
import VerifyEmailForm from '@/components/auth/VerifyEmailForm';

export default function VerifyEmailPage() {
  return (
    <>
      <div className="text-center mb-6">
        <MailCheck className="h-8 w-8 text-primary-500 mx-auto mb-2" />
        <h1 className="text-2xl font-bold">Verify your email</h1>
        <p className="text-sm text-dark-200 mt-1">One more step to activate your account</p>
      </div>
      <Suspense fallback={null}>
        <VerifyEmailForm />
      </Suspense>
      <p className="text-center text-sm text-dark-300 mt-6">
        Wrong account?{' '}
        <Link href="/register" className="text-primary-400 hover:underline">
          Start over
        </Link>
      </p>
    </>
  );
}
