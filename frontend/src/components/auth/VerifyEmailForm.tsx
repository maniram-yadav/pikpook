'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { verifyEmailSchema, type VerifyEmailFormData } from '@/lib/validators/auth.schema';
import apiClient from '@/lib/apiClient';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';

  const [error, setError] = useState('');
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VerifyEmailFormData>({ resolver: zodResolver(verifyEmailSchema) });

  if (!email) {
    return (
      <div className="text-center space-y-2">
        <p className="text-sm text-dark-200">
          We couldn&apos;t find an email to verify. Please register or sign in again.
        </p>
        <Link href="/register" className="text-sm text-primary-400 hover:underline">
          Back to sign up
        </Link>
      </div>
    );
  }

  if (verified) {
    return (
      <div className="text-center space-y-2">
        <p className="text-sm text-dark-200">
          Your email has been verified. Redirecting you to sign in&hellip;
        </p>
      </div>
    );
  }

  const resendOtp = async () => {
    setError('');
    setResending(true);
    try {
      await apiClient.post('/api/auth/resend-verification-otp', { email });
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to resend the code.');
    } finally {
      setResending(false);
    }
  };

  const onSubmit = async (data: VerifyEmailFormData) => {
    setError('');
    try {
      await apiClient.post('/api/auth/verify-email', { email, otp: data.otp });
      setVerified(true);
      setTimeout(() => router.push('/login?verified=true'), 2000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Invalid or expired code.');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-600/10 border border-red-600/30 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <p className="text-sm text-dark-200">
        We sent a 6-digit code to <span className="font-medium">{email}</span>. It expires in
        10 minutes.
      </p>

      <Input
        label="Verification Code"
        inputMode="numeric"
        maxLength={6}
        placeholder="123456"
        error={errors.otp?.message}
        {...register('otp')}
      />

      <Button type="submit" className="w-full" loading={isSubmitting}>
        Verify Email
      </Button>

      <button
        type="button"
        onClick={resendOtp}
        disabled={resending}
        className="w-full text-center text-sm text-primary-400 hover:underline disabled:opacity-50"
      >
        {resending ? 'Resending…' : "Didn't get a code? Resend"}
      </button>
    </form>
  );
}
