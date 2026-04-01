'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useGenerationStore } from '@/store/generationStore';
import type { JobUpdate } from '@/types/generation.types';

export interface JobState {
  status: 'queued' | 'processing' | 'done' | 'failed';
  progress: number;
  imageUrl?: string;
  error?: string;
}

export function useGenerationJob(jobId: string) {
  const [state, setState] = useState<JobState>({ status: 'queued', progress: 0 });
  const updateJob = useGenerationStore((s) => s.updateJob);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!jobId) return;

    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    const es = new EventSource(`${apiUrl}/api/image/jobs/${jobId}/stream`, {
      withCredentials: true,
    });

    es.onmessage = (event) => {
      const data = JSON.parse(event.data) as JobUpdate;
      setState(data);
      updateJob(jobId, data);
      if (data.status === 'done' || data.status === 'failed') {
        queryClient.invalidateQueries({ queryKey: ['wallet-balance'] });
        es.close();
      }
    };

    es.onerror = () => {
      setState((prev) => ({ ...prev, status: 'failed' }));
      es.close();
    };

    return () => es.close();
  }, [jobId, updateJob]);

  return state;
}
