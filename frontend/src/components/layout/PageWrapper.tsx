'use client';

import { useUIStore } from '@/store/uiStore';
import { cn } from '@/utils/cn';

interface PageWrapperProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
}

export default function PageWrapper({ children, title, description }: PageWrapperProps) {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);

  return (
    <main
      className={cn(
        'min-h-[calc(100vh-4rem)] transition-all duration-300 p-6',
        sidebarOpen ? 'lg:ml-64' : 'lg:ml-16',
      )}
    >
      {(title || description) && (
        <div className="mb-6">
          {title && <h1 className="text-2xl font-bold">{title}</h1>}
          {description && <p className="mt-1 text-sm text-dark-200">{description}</p>}
        </div>
      )}
      {children}
    </main>
  );
}
