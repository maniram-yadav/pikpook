'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordFormData,
  type ResetPasswordFormData,
} from '@/lib/validators/auth.schema';
import apiClient from '@/lib/apiClient';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

type Step = 'request' | 'reset' | 'done';

export default function ForgotPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [resending, setResending] = useState(false);

  const requestForm = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const resetForm = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const requestOtp = async (data: ForgotPasswordFormData) => {
    setError('');
    try {
      await apiClient.post('/api/auth/forgot-password', { email: data.email });
      setEmail(data.email);
      setStep('reset');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Something went wrong. Please try again.');
    }
  };

  const resendOtp = async () => {
    setError('');
    setResending(true);
    try {
      await apiClient.post('/api/auth/forgot-password', { email });
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to resend the code.');
    } finally {
      setResending(false);
    }
  };

  const submitReset = async (data: ResetPasswordFormData) => {
    setError('');
    try {
      await apiClient.post('/api/auth/reset-password', {
        email,
        otp: data.otp,
        newPassword: data.newPassword,
      });
      setStep('done');
      setTimeout(() => router.push('/login'), 2000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Invalid or expired code.');
    }
  };

  if (step === 'done') {
    return (
      <div className="text-center space-y-2">
        <p className="text-sm text-dark-200">
          Your password has been reset. Redirecting you to sign in&hellip;
        </p>
      </div>
    );
  }

  if (step === 'reset') {
    return (
      <form onSubmit={resetForm.handleSubmit(submitReset)} className="space-y-4">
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
          error={resetForm.formState.errors.otp?.message}
          {...resetForm.register('otp')}
        />

        <Input
          label="New Password"
          type="password"
          placeholder="At least 8 characters"
          error={resetForm.formState.errors.newPassword?.message}
          {...resetForm.register('newPassword')}
        />

        <Input
          label="Confirm New Password"
          type="password"
          placeholder="Re-enter your new password"
          error={resetForm.formState.errors.confirmPassword?.message}
          {...resetForm.register('confirmPassword')}
        />

        <Button type="submit" className="w-full" loading={resetForm.formState.isSubmitting}>
          Reset Password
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

  return (
    <form onSubmit={requestForm.handleSubmit(requestOtp)} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-600/10 border border-red-600/30 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <p className="text-sm text-dark-200">
        Enter your account email and we&apos;ll send you a code to reset your password.
      </p>

      <Input
        label="Email"
        type="email"
        placeholder="you@example.com"
        error={requestForm.formState.errors.email?.message}
        {...requestForm.register('email')}
      />

      <Button type="submit" className="w-full" loading={requestForm.formState.isSubmitting}>
        Send Code
      </Button>
    </form>
  );
}
