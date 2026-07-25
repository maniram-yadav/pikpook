'use client';

import { useSession, signOut } from 'next-auth/react';
import { Menu, LogOut, User } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { useWalletStore } from '@/store/walletStore';
import { formatTokens } from '@/utils/formatTokens';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

export default function Topbar() {
  const { data: session } = useSession();
  const { sidebarOpen, toggleSidebar } = useUIStore();
  const balance = useWalletStore((s) => s.balance);

  return (
    <header
      className={cn(
        'sticky top-0 z-30 h-16 bg-zinc-200 backdrop-blur-md border-b border-slate-200 shadow-md shadow-slate-900/5 flex items-center justify-between px-6 transition-[margin] duration-300',
        sidebarOpen ? 'lg:ml-64' : 'lg:ml-16',
      )}
    >
      <button
        onClick={toggleSidebar}
        className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-all duration-200 hover:scale-105"
        aria-label="Toggle menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex-1" />

      <div className="flex items-center gap-4">
        <Badge variant="success" className="p-2 transition-transform duration-200 hover:scale-105">
          {formatTokens(balance)}
        </Badge>

        {session?.user && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-slate-400" />
              <span className="text-slate-700 hidden sm:inline">
                {session.user.name || session.user.email}
              </span>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="group p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all duration-200 hover:scale-105 active:scale-95"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
