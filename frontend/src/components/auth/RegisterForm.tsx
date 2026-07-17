'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { registerSchema, type RegisterFormData } from '@/lib/validators/auth.schema';
import apiClient from '@/lib/apiClient';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import OAuthButtons from './OAuthButtons';

export default function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (data: RegisterFormData) => {
    setError('');
    try {
      await apiClient.post('/api/auth/register', {
        email: data.email,
        password: data.password,
        name: data.name,
      });
      router.push(`/verify-email?email=${encodeURIComponent(data.email)}`);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Registration failed');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-600/10 border border-red-600/30 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <Input
        label="Name"
        placeholder="Your name"
        error={errors.name?.message}
        {...register('name')}
      />

      <Input
        label="Email"
        type="email"
        placeholder="you@example.com"
        error={errors.email?.message}
        {...register('email')}
      />

      <Input
        label="Password"
        type="password"
        placeholder="At least 8 characters"
        error={errors.password?.message}
        {...register('password')}
      />

      <Input
        label="Confirm Password"
        type="password"
        placeholder="Re-enter your password"
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />

      <Button type="submit" className="w-full" loading={isSubmitting}>
        Create Account
      </Button>

      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center mt-4">
          <div className="w-full border-t border-dark-500" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-dark-50 px-2 text-white-300">or continue with</span>
        </div>
      </div>

      <OAuthButtons />
    </form>
  );
}
