'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import apiClient from '@/lib/apiClient';
import type { GenerationResult } from '@/types/generation.types';
import type { PaginationMeta } from '@/types/api.types';

interface HistoryPage {
  jobs: GenerationResult[];
  meta: PaginationMeta;
}

export function useImageHistory(filters?: { status?: string; model?: string }) {
  const query = useInfiniteQuery({
    queryKey: ['image-history', filters],
    queryFn: async ({ pageParam = 1 }) => {
      const params = new URLSearchParams({
        page: String(pageParam),
        limit: '20',
      });
      if (filters?.status) params.set('status', filters.status);
      if (filters?.model) params.set('model', filters.model);

      const { data } = await apiClient.get(`/api/image/history?${params}`);
      const jobs = (data.data.data || []).map((job: any) => ({
        jobId: job._id,
        imageUrl: job.imageUrl,
        prompt: job.prompt,
        model: job.model,
        style: job.style,
        createdAt: job.createdAt,
      }));
      return {
        jobs,
        meta: {
          page: data.data.page,
          totalPages: data.data.totalPages,
          total: data.data.total,
          limit: data.data.limit,
        },
      } as HistoryPage;
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.meta.page < lastPage.meta.totalPages) {
        return lastPage.meta.page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
  });

  const images = query.data?.pages.flatMap((p) => p.jobs) ?? [];

  return {
    images,
    isLoading: query.isLoading,
    hasMore: query.hasNextPage,
    loadMore: query.fetchNextPage,
    isFetchingMore: query.isFetchingNextPage,
    refetch: query.refetch,
  };
}
