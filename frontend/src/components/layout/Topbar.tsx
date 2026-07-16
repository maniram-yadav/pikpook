'use client';

import { useSession, signOut } from 'next-auth/react';
import { Menu, LogOut, User } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { useWalletStore } from '@/store/walletStore';
import { formatTokens } from '@/utils/formatTokens';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export default function Topbar() {
  const { data: session } = useSession();
  const { sidebarOpen, toggleSidebar } = useUIStore();
  const balance = useWalletStore((s) => s.balance);

  return (
    <header
      className="sticky top-0 z-30 h-16 bg-dark-800/95 backdrop-blur border-b border-dark-600 flex items-center justify-between px-6"
      style={{ marginLeft: sidebarOpen ? '16rem' : '4rem' }}
    >
      <button
        onClick={toggleSidebar}
        className="lg:hidden p-2 rounded-lg hover:bg-dark-600"
        aria-label="Toggle menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex-1" />

      <div className="flex items-center gap-4 ">
        <Badge variant="success">{formatTokens(balance)}</Badge>

        {session?.user && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-dark-200" />
              <span className="text-dark-100 hidden sm:inline">
                {session.user.name || session.user.email}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => signOut({ callbackUrl: '/login' })}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
