'use client';

import { useUIStore } from '@/store/uiStore';

interface PageWrapperProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
}

export default function PageWrapper({ children, title, description }: PageWrapperProps) {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);

  return (
    <main
      className="min-h-[calc(100vh-4rem)] transition-all duration-300 p-6"
      style={{ marginLeft: sidebarOpen ? '16rem' : '4rem' }}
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
