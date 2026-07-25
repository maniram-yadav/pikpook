'use client';

import { useState } from 'react';
import PageWrapper from '@/components/layout/PageWrapper';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Slider } from '@/components/ui/Slider';
import { Badge } from '@/components/ui/Badge';
import ImageUploader from '@/components/style-transfer/ImageUploader';
import StyleGrid from '@/components/style-transfer/StyleGrid';
import CompareSlider from '@/components/style-transfer/CompareSlider';
import { useToast } from '@/providers/ToastProvider';
import { useWalletStore } from '@/store/walletStore';
import { formatTokens } from '@/utils/formatTokens';
import apiClient from '@/lib/apiClient';
import { hasSufficientBalance } from '@/lib/tokenGuard';
import { useGenerationJob } from '@/hooks/useGenerationJob';

const SIZE_OPTIONS = [
  { value: '1024x1024', label: '1024 × 1024 (Square)' },
  { value: '1024x1820', label: '1024 × 1820 (Portrait)' },
  { value: '1820x1024', label: '1820 × 1024 (Landscape)' },
];

export default function StyleTransferPage() {
  const { addToast } = useToast();
  const { balance, deductOptimistic } = useWalletStore();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [style, setStyle] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [strength, setStrength] = useState(0.7);
  const [size, setSize] = useState('1024x1024');
  const [jobId, setJobId] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const jobState = useGenerationJob(jobId ?? '');

  // Sync result URL from SSE job state
  if (jobState.status === 'done' && jobState.imageUrl && !resultUrl) {
    setResultUrl(jobState.imageUrl);
  }

  const estimatedCost = 50;
  const canSubmit = !!file && !!style && balance >= estimatedCost && !submitting && jobState.status !== 'processing';

  const [width, height] = size.split('x').map(Number);

  const handleSubmit = async () => {
    if (!file || !style) return;
    if (!hasSufficientBalance()) return;
    setSubmitting(true);
    setResultUrl(null);
    setJobId(null);

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('style', style);
      formData.append('strength', String(strength));
      formData.append('model', 'openai/gpt-image-1');
      formData.append('width', String(width));
      formData.append('height', String(height));
      formData.append('format', 'png');
      formData.append('steps', '30');
      formData.append('cfgScale', '7');
      formData.append('count', '1');
      formData.append('prompt', customPrompt || style);
      if (negativePrompt) formData.append('negativePrompt', negativePrompt);

      const { data } = await apiClient.post('/api/image/style-transfer', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (data.success) {
        deductOptimistic(estimatedCost);
        const firstJobId = data.data.jobIds?.[0];
        if (firstJobId) setJobId(firstJobId);
        addToast('Style transfer queued! result will appear in Gallery.', 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.error?.message || 'Style transfer failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const isProcessing = jobId && (jobState.status === 'queued' || jobState.status === 'processing');

  return (
    <PageWrapper title="Style Transfer" description="Upload an image and transform it into different artistic styles.">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Card className="p-6">
            <ImageUploader
              file={file}
              preview={preview}
              onFileChange={(f, p) => { setFile(f); setPreview(p); setResultUrl(null); setJobId(null); }}
            />
          </Card>

          <Card className="p-6 space-y-5">
            <StyleGrid selected={style} onSelect={setStyle} />

            <Select
              label="Output size"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              options={SIZE_OPTIONS}
            />

            <Slider
              label={`Style strength: ${strength.toFixed(1)}`}
              min={0.1}
              max={1}
              step={0.1}
              value={strength}
              onChange={setStrength}
            />

            <div>
              <label className="block text-sm font-medium mb-1">
                Additional prompt <span className="text-dark-400 font-normal">(optional)</span>
              </label>
              <textarea
                rows={2}
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Add extra guidance for the style transfer…"
                className="w-full rounded-lg  border border-dark-500 px-3 py-2 text-sm text-dark-900 placeholder-dark-400 focus:border-primary-500 focus:outline-none resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Negative prompt <span className="text-dark-400 font-normal">(optional)</span>
              </label>
              <textarea
                rows={2}
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
                placeholder="Describe what you don't want in the result…"
                className="w-full rounded-lg bg-white border border-dark-500 px-3 py-2 text-sm text-dark-900 placeholder-dark-400 focus:border-primary-500 focus:outline-none resize-none"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <Badge variant="info">Est. cost: {formatTokens(estimatedCost)}</Badge>
              <Button onClick={handleSubmit} loading={submitting || !!isProcessing} disabled={!canSubmit}>
                Transform Image
              </Button>
            </div>
          </Card>
        </div>

        <div>
          {isProcessing ? (
            <Card className="aspect-square flex flex-col items-center justify-center gap-3">
              <div className="animate-spin h-8 w-8 border-2 border-primary-500 border-t-transparent rounded-full" />
              <p className="text-sm text-dark-300">
                {jobState.status === 'processing' ? `Processing… ${jobState.progress ?? 0}%` : 'Queued…'}
              </p>
            </Card>
          ) : preview && resultUrl ? (
            <CompareSlider originalUrl={preview} styledUrl={resultUrl} />
          ) : resultUrl ? (
            <Card className="overflow-hidden">
              <img src={resultUrl} alt="Styled result" className="w-full rounded-lg" />
            </Card>
          ) : (
            <Card className="aspect-square flex items-center justify-center">
              <p className="text-dark-400 text-sm">Result will appear here</p>
            </Card>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
