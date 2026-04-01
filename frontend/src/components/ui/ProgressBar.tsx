'use client';

import { cn } from '@/utils/cn';

interface ProgressBarProps {
  progress: number;
  size?: 'sm' | 'md';
  color?: 'primary' | 'success' | 'warning';
  showLabel?: boolean;
  className?: string;
}

const sizeClasses: Record<string, string> = {
  sm: 'h-1.5',
  md: 'h-3',
};

const colorClasses: Record<string, string> = {
  primary: 'bg-indigo-600 dark:bg-indigo-500',
  success: 'bg-green-500 dark:bg-green-400',
  warning: 'bg-yellow-500 dark:bg-yellow-400',
};

export function ProgressBar({
  progress,
  size = 'md',
  color = 'primary',
  showLabel = false,
  className,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, progress));

  return (
    <div className={cn('w-full', className)}>
      {showLabel && (
        <div className="mb-1.5 flex justify-between text-sm">
          <span className="font-medium text-gray-700 dark:text-gray-300">Progress</span>
          <span className="font-semibold text-gray-900 dark:text-gray-100">{Math.round(clamped)}%</span>
        </div>
      )}
      <div
        className={cn(
          'w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700',
          sizeClasses[size]
        )}
      >
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500 ease-out',
            colorClasses[color]
          )}
          style={{ width: `${clamped}%` }}
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  );
}
