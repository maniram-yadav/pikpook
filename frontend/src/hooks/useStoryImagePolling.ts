import { useCallback, useRef } from 'react';
import apiClient from '@/lib/apiClient';
import { POLL_INTERVAL_MS } from '@/lib/config';

const MAX_POLLS = 150; // matches useSceneGeneration's single-scene cap

interface ImagePollTarget {
  sceneIndex: number;
  jobId: string;
}

interface ImagePollCallbacks {
  onUpdate: (sceneIndex: number, status: 'generating' | 'done' | 'failed', imageUrl: string | null, progress: number) => void;
}

export function useStoryImagePolling() {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopPolling = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startPolling = useCallback((targets: ImagePollTarget[], { onUpdate }: ImagePollCallbacks) => {
    stopPolling();

    const poll = (jobs: ImagePollTarget[], pollCount: number) => {
      if (jobs.length === 0 || pollCount >= MAX_POLLS) return;

      timerRef.current = setTimeout(async () => {
        const results = await Promise.all(
          jobs.map(async ({ sceneIndex, jobId }) => {
            try {
              const { data } = await apiClient.get(`/api/image/jobs/${jobId}`);
              return { sceneIndex, jobId, job: data.success ? data.data : null };
            } catch {
              return { sceneIndex, jobId, job: null };
            }
          }),
        );

        const stillPending: ImagePollTarget[] = [];
        for (const { sceneIndex, jobId, job } of results) {
          if (!job) {
            stillPending.push({ sceneIndex, jobId });
            continue;
          }
          if (job.status === 'done') {
            onUpdate(sceneIndex, 'done', job.imageUrl, 100);
          } else if (job.status === 'failed' || job.status === 'cancelled') {
            onUpdate(sceneIndex, 'failed', null, job.progress ?? 0);
          } else {
            onUpdate(sceneIndex, 'generating', null, job.progress ?? 0);
            stillPending.push({ sceneIndex, jobId });
          }
        }

        poll(stillPending, pollCount + 1);
      }, POLL_INTERVAL_MS);
    };

    poll(targets, 0);
  }, [stopPolling]);

  return { startPolling, stopPolling };
}
