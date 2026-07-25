'use client';

'use client';

import { useState, useEffect } from 'react';
import PageWrapper from '@/components/layout/PageWrapper';
import ImageCard from '@/components/generation/ImageCard';
import VideoModal from '@/components/video/VideoModal';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import apiClient from '@/lib/apiClient';
import { hasSufficientBalance } from '@/lib/tokenGuard';
import { useToast } from '@/providers/ToastProvider';
import type { GenerationResult } from '@/types/generation.types';

interface VideoModalState {
  open: boolean;
  imageUrl: string;
  jobId: string;
  prompt: string;
}

export default function GalleryPage() {
  const { addToast } = useToast();
  const [images, setImages] = useState<GenerationResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [statusFilter, setStatusFilter] = useState('done');
  const [modelFilter, setModelFilter] = useState('');
  const [videoModal, setVideoModal] = useState<VideoModalState>({
    open: false, imageUrl: '', jobId: '', prompt: '',
  });

  const handleRegenerate = async (img: GenerationResult) => {
    if (!hasSufficientBalance()) return;
    try {
      const { data } = await apiClient.post('/api/image/generate', {
        prompt: img.prompt,
        model: img.model,
        style: img.style,
        width: 1024,
        height: 1024,
        format: 'png',
        steps: 30,
        cfgScale: 7,
        count: 1,
      });
      if (data.success) {
        addToast('Image queued for regeneration', 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.error?.message || 'Regeneration failed', 'error');
    }
  };

  const fetchImages = async (p: number, reset = false) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p), limit: '20', status: statusFilter });
      if (modelFilter) params.set('model', modelFilter);

      const { data } = await apiClient.get(`/api/image/history?${params}`);
      if (data.success) {
        const newImages = (data.data.data || []).map((job: any) => ({
          jobId: job._id,
          imageUrl: job.imageUrl,
          prompt: job.prompt,
          model: job.model,
          style: job.style,
          createdAt: job.createdAt,
        }));
        setImages(reset ? newImages : (prev) => [...prev, ...newImages]);
        setHasMore(data.data.page < data.data.totalPages);
      }
    } catch {
      // handled by interceptor
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    fetchImages(1, true);
  }, [statusFilter, modelFilter]);

  const loadMore = () => {
    const next = page + 1;
    setPage(next);
    fetchImages(next);
  };

  return (
    <>
    <PageWrapper title="Gallery" description="Browse your generated images.">
      <div className="flex gap-3 mb-6">
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: 'done', label: 'Completed' },
            { value: 'failed', label: 'Failed' },
            { value: '', label: 'All' },
          ]}
        />
        <Select
          value={modelFilter}
          onChange={(e) => setModelFilter(e.target.value)}
          options={[
            { value: '', label: 'All Models' },
            { value: 'openai/gpt-image-1', label: 'GPT Image 1' },
            { value: 'stability/sdxl', label: 'Stable Diffusion XL' },
            { value: 'replicate/sdxl', label: 'Replicate' },
            { value: 'google/imagen-3', label: 'Google Imagen 3' },
          ]}
        />
      </div>

      {loading && images.length === 0 ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : images.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-dark-400">No images found. Start generating!</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {images.map((img) => (
              <ImageCard
                key={img.jobId}
                jobId={img.jobId}
                imageUrl={img.imageUrl}
                prompt={img.prompt}
                model={img.model}
                style={img.style}
                createdAt={img.createdAt}
                onRegenerate={() => handleRegenerate(img)}
                onGenerateVideo={() => setVideoModal({ open: true, imageUrl: img.imageUrl, jobId: img.jobId, prompt: img.prompt })}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center mt-8">
              <Button variant="outline" onClick={loadMore} loading={loading}>
                Load More
              </Button>
            </div>
          )}
        </>
      )}
    </PageWrapper>

    <VideoModal
      open={videoModal.open}
      onClose={() => setVideoModal((s) => ({ ...s, open: false }))}
      sourceImageUrl={videoModal.imageUrl}
      initialPrompt={videoModal.prompt}
    />
  </>
  );
}
