'use client';

import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

const typeStyles: Record<string, { bar: string; icon: string }> = {
  success: {
    bar: 'bg-green-500',
    icon: 'text-green-600 dark:text-green-400',
  },
  error: {
    bar: 'bg-red-500',
    icon: 'text-red-600 dark:text-red-400',
  },
  info: {
    bar: 'bg-blue-500',
    icon: 'text-blue-600 dark:text-blue-400',
  },
};

export function Toast({ message, type = 'info', onClose }: ToastProps) {
  const styles = typeStyles[type];

  return (
    <motion.div
      className="pointer-events-auto flex w-full max-w-sm overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800"
      initial={{ opacity: 0, x: 80, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 80, scale: 0.95 }}
      transition={{ duration: 0.2 }}
    >
      <div className={cn('w-1 shrink-0', styles.bar)} />
      <div className="flex flex-1 items-center gap-3 px-4 py-3">
        <span className={cn('text-sm', styles.icon)}>
          {type === 'success' && (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
          {type === 'error' && (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          )}
          {type === 'info' && (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20 10 10 0 000-20z" />
            </svg>
          )}
        </span>
        <p className="flex-1 text-sm text-gray-700 dark:text-gray-200">{message}</p>
        <button
          onClick={onClose}
          className="rounded p-1 text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-gray-300"
          aria-label="Close"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </motion.div>
  );
}
