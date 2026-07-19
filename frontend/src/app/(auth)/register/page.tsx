'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import RegisterForm from '@/components/auth/RegisterForm';

export default function RegisterPage() {
  return (
    <>
      <div className="text-center mb-6">
        <div><a href='/' className='float-left text-blue'>Home</a></div>
        <Sparkles className="h-8 w-8 text-primary-500 mx-auto mb-2" />
        <h1 className="text-2xl font-bold">Create account</h1>
        <p className="text-sm text-dark-200 mt-1">Get started with AI Content generation</p>
      </div>
      <RegisterForm />
      <p className="text-center text-sm text-dark-300 mt-6">
        Already have an account?{' '}
        <Link href="/login" className="text-primary-400 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
