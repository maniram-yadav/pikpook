'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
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
const DEBOUNCE_MS = 350;

interface AudioJobsListProps {
  refreshKey?: number;
}

export default function AudioJobsList({ refreshKey }: AudioJobsListProps) {
  const [jobs, setJobs]           = useState<AudioJob[]>([]);
  const [status, setStatus]       = useState<AudioStatus | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading]     = useState(true);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce the search input
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, DEBOUNCE_MS);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [searchInput]);

  const fetchJobs = useCallback(async () => {
    try {
      let data;
      if (searchQuery) {
        const res = await apiClient.get('/api/audio/jobs/search', {
          params: { q: searchQuery, limit: '20' },
        });
        data = res.data;
      } else {
        const params: Record<string, string> = { limit: '20' };
        if (status) params.status = status;
        const res = await apiClient.get('/api/audio/jobs', { params });
        data = res.data;
      }
      if (data.success) setJobs(data.data.data);
    } finally {
      setLoading(false);
    }
  }, [status, searchQuery]);

  // Fetch on mount, filter/search/refreshKey change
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

  const clearSearch = () => {
    setSearchInput('');
    setSearchQuery('');
  };

  return (
    <div className="space-y-4">
      {/* Search + filters row */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Identifier search */}
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-dark-400 pointer-events-none" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by identifier…"
            className="w-full rounded-lg bg-dark-700 border border-dark-500 pl-9 pr-8 py-1.5 text-xs text-dark-50 focus:border-primary-500 focus:outline-none"
          />
          {searchInput && (
            <button
              onClick={clearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Status filters — hidden when searching */}
        {!searchQuery && (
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
        )}
      </div>

      {/* List */}
      {loading ? (
        <div className="text-sm text-dark-400 py-8 text-center">Loading…</div>
      ) : jobs.length === 0 ? (
        <div className="text-sm text-dark-400 py-8 text-center">
          {searchQuery ? `No audio jobs matching "${searchQuery}"` : 'No audio jobs found.'}
        </div>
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
