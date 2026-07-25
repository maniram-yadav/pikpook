'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Sparkles,
  BookOpen,
  Palette,
  Image,
  Video,
  Mic,
  Wallet,
  Settings,
  ChevronLeft,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { useUIStore } from '@/store/uiStore';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/generate', label: 'Generate', icon: Sparkles },
  { href: '/story', label: 'Story Mode', icon: BookOpen },
  { href: '/style-transfer', label: 'Style Transfer', icon: Palette },
  { href: '/gallery', label: 'Gallery', icon: Image },
  { href: '/video', label: 'Video', icon: Video },
  { href: '/audio', label: 'Audio', icon: Mic },
  { href: '/wallet', label: 'Wallet', icon: Wallet },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, toggleSidebar, setSidebarOpen } = useUIStore();

  useEffect(() => {
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, [setSidebarOpen]);

  return (
    <>
      {/* Mobile backdrop — closes the drawer without affecting main content layout */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={toggleSidebar}
          aria-hidden="true"
        />
      )}
      <aside
        className={cn(
          'fixed left-0 top-0 z-40 h-full w-64 bg-gradient-to-b from-white to-slate-50 border-r border-slate-300 transition-all duration-300 flex flex-col shadow-xl shadow-indigo-900/5',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          'lg:translate-x-0',
          sidebarOpen ? 'lg:w-64' : 'lg:w-16',
        )}
      >
      {/* Logo */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-slate-200">
        {sidebarOpen && (
          <div className="flex items-center gap-2 group animate-fade-up">
            <div className="relative shrink-0">
              <Sparkles className="h-5 w-5 text-primary-600 group-hover:text-primary-500 group-hover:rotate-12 transition-all duration-300" />
              <div className="absolute inset-0 blur-md bg-primary-500/20 rounded-full" />
            </div>
            <span className="font-bold text-sm whitespace-nowrap text-slate-900">PikPook</span>
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-all duration-200 hover:scale-110 active:scale-95"
          aria-label="Toggle sidebar"
        >
          <ChevronLeft
            className={cn('h-5 w-5 transition-transform duration-300', !sidebarOpen && 'rotate-180')}
          />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {navItems.map((item, i) => {
          const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'group relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 animate-fade-up',
                isActive
                  ? 'bg-primary-50 text-primary-700 shadow-sm shadow-primary-900/5'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 hover:translate-x-1',
              )}
              style={{ animationDelay: `${i * 40}ms` }}
              title={!sidebarOpen ? item.label : undefined}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-primary-500 animate-pulse-slow" />
              )}
              <item.icon
                className={cn(
                  'h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3',
                  isActive && 'text-primary-600',
                )}
              />
              {sidebarOpen && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>
      </aside>
    </>
  );
}
