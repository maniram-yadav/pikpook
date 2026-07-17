'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import LoginForm from '@/components/auth/LoginForm';

export default function LoginPage() {
  return (
    <div className='p-1'>
      <div className="text-center mb-6">
        <div><a href='/' className='float-left text-blue'>Home</a></div>
        <Sparkles className="h-8 w-8 text-primary-500 mx-auto mb-2" />
        <h1 className="text-2xl font-bold">Welcome back</h1>
        <p className="text-sm text-dark-200 mt-1">Sign in to your account</p>
      </div>
      <LoginForm />
      <p className="text-center text-sm text-dark-300 mt-6">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="text-primary-400 hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}
