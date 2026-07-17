'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Search } from 'lucide-react';
import apiClient from '@/lib/apiClient';
import { Spinner } from '@/components/ui/Spinner';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import VideoJobCard from './VideoJobCard';
import type { VideoJob, VideoStatus, VideoJobType } from '@/types/video.types';

const ACTIVE_STATUSES = ['queued', 'processing'];

interface Filters {
  status: string;
  jobType: string;
  search: string;
}

export default function VideoJobsList() {
  const [jobs, setJobs] = useState<VideoJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [filters, setFilters] = useState<Filters>({ status: '', jobType: '', search: '' });
  const autoRefreshRef = useRef<NodeJS.Timeout | null>(null);

  const fetchJobs = useCallback(async (p: number, reset = false, currentFilters = filters) => {
    if (reset) setLoading(true);
    try {
      let url: string;
      if (currentFilters.search.trim()) {
        url = `/api/video/jobs/search?q=${encodeURIComponent(currentFilters.search.trim())}&page=${p}&limit=12`;
      } else {
        const params = new URLSearchParams({ page: String(p), limit: '12' });
        if (currentFilters.status) params.set('status', currentFilters.status);
        if (currentFilters.jobType) params.set('jobType', currentFilters.jobType);
        url = `/api/video/jobs?${params}`;
      }

      const { data } = await apiClient.get(url);
      if (data.success) {
        const newJobs: VideoJob[] = data.data.data ?? [];
        setJobs(reset ? newJobs : (prev) => {
          // Merge: update existing, append new
          const map = new Map(prev.map((j) => [j._id, j]));
          newJobs.forEach((j) => map.set(j._id, j));
          return Array.from(map.values());
        });
        setHasMore(data.data.page < data.data.totalPages);
      }
    } catch {
      // handled by interceptor
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Initial load and filter changes
  useEffect(() => {
    setPage(1);
    fetchJobs(1, true, filters);
  }, [filters.status, filters.jobType]);

  // Search with debounce
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      fetchJobs(1, true, filters);
    }, 400);
    return () => clearTimeout(t);
  }, [filters.search]);

  // Auto-refresh while active jobs exist
  useEffect(() => {
    const hasActive = jobs.some((j) => ACTIVE_STATUSES.includes(j.status));
    if (hasActive) {
      autoRefreshRef.current = setInterval(() => fetchJobs(1, false, filters), 5000);
    } else {
      if (autoRefreshRef.current) clearInterval(autoRefreshRef.current);
    }
    return () => { if (autoRefreshRef.current) clearInterval(autoRefreshRef.current); };
  }, [jobs, filters]);

  const loadMore = () => {
    const next = page + 1;
    setPage(next);
    fetchJobs(next, false, filters);
  };

  const setFilter = (key: keyof Filters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-dark-400" />
          <input
            type="text"
            placeholder="Search by identifier…"
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg border bg-slate-100 border-dark-150  shadow-lg text-sm text-dark-900 focus:border-primary-500 focus:outline-none"
          />
        </div>
        <Select
          value={filters.status}
          onChange={(e) => setFilter('status', e.target.value)}
          options={[
            { value: '', label: 'All statuses' },
            { value: 'queued', label: 'Queued' },
            { value: 'processing', label: 'Processing' },
            { value: 'done', label: 'Done' },
            { value: 'failed', label: 'Failed' },
            { value: 'cancelled', label: 'Cancelled' },
          ]}
        />
        <Select
          value={filters.jobType}
          onChange={(e) => setFilter('jobType', e.target.value)}
          options={[
            { value: '', label: 'All types' },
            { value: 'text2video', label: 'Text → Video' },
            { value: 'image2video', label: 'Image → Video' },
          ]}
        />
      </div>

      {/* Content */}
      {loading && jobs.length === 0 ? (
        <div className="flex justify-center py-12">
          <Spinner size="md" />
        </div>
      ) : jobs.length === 0 ? (
        <p className="text-sm text-dark-400 text-center py-12">No video jobs yet.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {jobs.map((job) => (
              <VideoJobCard key={job._id} job={job} />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-4">
              <Button variant="outline" size="sm" onClick={loadMore} loading={loading}>
                Load more
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
