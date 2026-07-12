'use client';

import { useState, useEffect, useRef } from 'react';
import apiClient from '@/lib/apiClient';
import { POLL_INTERVAL_MS } from '@/lib/config';
import type { VideoJob } from '@/types/video.types';
const TERMINAL_STATUSES = ['done', 'failed', 'cancelled'];

export function useVideoJob(jobId: string | null) {
  const [job, setJob] = useState<Partial<VideoJob> | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!jobId) return;

    const poll = async () => {
      try {
        const { data } = await apiClient.get(`/api/video/jobs/${jobId}`);
        if (data.success) {
          setJob(data.data);
          if (TERMINAL_STATUSES.includes(data.data.status)) {
            if (intervalRef.current) clearInterval(intervalRef.current);
          }
        }
      } catch {
        // ignore transient errors
      }
    };

    poll();
    intervalRef.current = setInterval(poll, POLL_INTERVAL_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [jobId]);

  return job;
}
