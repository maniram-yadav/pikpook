import { useCallback, useRef } from 'react';
import apiClient from '@/lib/apiClient';

const MERGE_POLL_INTERVAL_MS = 30000;
const MERGE_MAX_POLLS = 10; // 10 * 30s = 5 minutes

interface MergePollTarget {
  sceneIndex: number;
  mergeJobId: string;
}

interface MergePollCallbacks {
  onUpdate: (sceneIndex: number, status: string, videoUrl: string | null, progress: number) => void;
}

export function useStoryMergePolling() {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopPolling = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startPolling = useCallback((targets: MergePollTarget[], { onUpdate }: MergePollCallbacks) => {
    stopPolling();

    const poll = (jobs: MergePollTarget[], pollCount: number) => {
      if (jobs.length === 0 || pollCount >= MERGE_MAX_POLLS) return;

      timerRef.current = setTimeout(async () => {
        const results = await Promise.all(
          jobs.map(async ({ sceneIndex, mergeJobId }) => {
            try {
              const { data } = await apiClient.get(`/api/story/merge/${mergeJobId}`);
              return { sceneIndex, mergeJobId, job: data.success ? data.data : null };
            } catch {
              return { sceneIndex, mergeJobId, job: null };
            }
          }),
        );

        const stillPending: MergePollTarget[] = [];
        for (const { sceneIndex, mergeJobId, job } of results) {
          if (!job) {
            stillPending.push({ sceneIndex, mergeJobId });
            continue;
          }
          onUpdate(sceneIndex, job.status, job.status === 'done' ? job.videoUrl : null, job.progress ?? 0);
          if (job.status !== 'done' && job.status !== 'failed' && job.status !== 'cancelled') {
            stillPending.push({ sceneIndex, mergeJobId });
          }
        }

        poll(stillPending, pollCount + 1);
      }, MERGE_POLL_INTERVAL_MS);
    };

    poll(targets, 0);
  }, [stopPolling]);

  return { startPolling, stopPolling };
}
