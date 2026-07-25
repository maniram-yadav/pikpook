'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Topbar from '@/components/layout/Topbar';
import { Spinner } from '@/components/ui/Spinner';
import { useWallet } from '@/hooks/useWallet';
import { InsufficientBalanceModal } from '@/components/wallet/InsufficientBalanceModal';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const router = useRouter();
  useWallet(); // bootstrap token balance on login and keep it fresh

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (status === 'unauthenticated') return null;

  return (
    <div className="bg-gray-50 text-slate-900 min-h-screen">
      <Sidebar />
      <Topbar />
      {children}
      <InsufficientBalanceModal />
    </div>
  );
}
