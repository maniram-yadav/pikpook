'use client';

import { useCallback, useEffect, useState } from 'react';
import apiClient from '@/lib/apiClient';
import AudioJobCard from './AudioJobCard';
import type { AudioJob, AudioStatus } from '@/types/audio.types';
import { cn } from '@/utils/cn';

const STATUS_FILTERS: { value: AudioStatus | ''; label: string }[] = [
  { value: '',           label: 'All'        },
  { value: 'queued',     label: 'Queued'     },
  { value: 'processing', label: 'Processing' },
  { value: 'done',       label: 'Done'       },
  { value: 'failed',     label: 'Failed'     },
];

const AUTO_REFRESH_INTERVAL = 4000;

interface AudioJobsListProps {
  refreshKey?: number;
}

export default function AudioJobsList({ refreshKey }: AudioJobsListProps) {
  const [jobs, setJobs]         = useState<AudioJob[]>([]);
  const [status, setStatus]     = useState<AudioStatus | ''>('');
  const [loading, setLoading]   = useState(true);

  const fetchJobs = useCallback(async () => {
    try {
      const params: Record<string, string> = { limit: '20' };
      if (status) params.status = status;
      const { data } = await apiClient.get('/api/audio/jobs', { params });
      if (data.success) setJobs(data.data.data);
    } finally {
      setLoading(false);
    }
  }, [status]);

  // Fetch on mount, filter change, or parent refresh
  useEffect(() => {
    setLoading(true);
    fetchJobs();
  }, [fetchJobs, refreshKey]);

  // Auto-refresh while any job is active
  useEffect(() => {
    const hasActive = jobs.some((j) => j.status === 'queued' || j.status === 'processing');
    if (!hasActive) return;
    const id = setInterval(fetchJobs, AUTO_REFRESH_INTERVAL);
    return () => clearInterval(id);
  }, [jobs, fetchJobs]);

  return (
    <div className="space-y-4">
      {/* Status filter */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setStatus(f.value)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium border transition-all',
              status === f.value
                ? 'border-primary-500 bg-primary-600/10 text-primary-400 ring-1 ring-primary-500/30'
                : 'border-dark-500 text-dark-300 hover:border-dark-300',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="text-sm text-dark-400 py-8 text-center">Loading…</div>
      ) : jobs.length === 0 ? (
        <div className="text-sm text-dark-400 py-8 text-center">No audio jobs found.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {jobs.map((job) => (
            <AudioJobCard key={job._id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}
