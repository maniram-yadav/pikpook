'use client';

import Link from 'next/link';
import { KeyRound } from 'lucide-react';
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm';

export default function ForgotPasswordPage() {
  return (
    <>
      <div className="text-center mb-6">
        <KeyRound className="h-8 w-8 text-primary-500 mx-auto mb-2" />
        <h1 className="text-2xl font-bold">Reset your password</h1>
        <p className="text-sm text-dark-200 mt-1">We&apos;ll email you a one-time code</p>
      </div>
      <ForgotPasswordForm />
      <p className="text-center text-sm text-dark-300 mt-6">
        Remembered your password?{' '}
        <Link href="/login" className="text-primary-400 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
