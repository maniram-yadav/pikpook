'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useGenerationStore } from '@/store/generationStore';
import type { JobUpdate } from '@/types/generation.types';

export function useParallelJobs(jobIds: string[]) {
  const updateJob = useGenerationStore((s) => s.updateJob);
  const jobs = useGenerationStore((s) => s.jobs);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (jobIds.length === 0) return;

    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    const sources: EventSource[] = [];

    jobIds.forEach((jobId) => {
      const es = new EventSource(`${apiUrl}/api/image/jobs/${jobId}/stream`, {
        withCredentials: true,
      });

      es.onmessage = (event) => {
        const data = JSON.parse(event.data) as JobUpdate;
        updateJob(jobId, data);
        if (data.status === 'done' || data.status === 'failed') {
          queryClient.invalidateQueries({ queryKey: ['wallet-balance'] });
          es.close();
        }
      };

      es.onerror = () => {
        updateJob(jobId, { status: 'failed' });
        es.close();
      };

      sources.push(es);
    });

    return () => {
      sources.forEach((es) => es.close());
    };
  }, [jobIds.join(','), updateJob]);

  return jobs.filter((j) => jobIds.includes(j.jobId));
}
