'use client';

import { useState } from 'react';
import PageWrapper from '@/components/layout/PageWrapper';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Slider from '@/components/ui/Slider';
import Badge from '@/components/ui/Badge';
import ImageUploader from '@/components/style-transfer/ImageUploader';
import StyleGrid from '@/components/style-transfer/StyleGrid';
import CompareSlider from '@/components/style-transfer/CompareSlider';
import { useToast } from '@/providers/ToastProvider';
import { useWalletStore } from '@/store/walletStore';
import { formatTokens } from '@/utils/formatTokens';
import apiClient from '@/lib/apiClient';

export default function StyleTransferPage() {
  const { addToast } = useToast();
  const { balance, deductOptimistic } = useWalletStore();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [style, setStyle] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [strength, setStrength] = useState(0.7);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const estimatedCost = 50;
  const canSubmit = !!file && !!style && balance >= estimatedCost;

  const handleSubmit = async () => {
    if (!file || !style) return;
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('style', style);
      formData.append('strength', String(strength));
      formData.append('model', 'openai/dall-e-3');
      if (customPrompt) formData.append('prompt', customPrompt);

      const { data } = await apiClient.post('/api/image/style-transfer', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (data.success) {
        deductOptimistic(estimatedCost);
        setResultUrl(data.data.imageUrl);
        addToast('Style transfer complete!', 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.error?.message || 'Style transfer failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageWrapper title="Style Transfer" description="Upload an image and transform it into different artistic styles.">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Card className="p-6">
            <ImageUploader
              file={file}
              preview={preview}
              onFileChange={(f, p) => { setFile(f); setPreview(p); setResultUrl(null); }}
            />
          </Card>

          <Card className="p-6 space-y-5">
            <StyleGrid selected={style} onSelect={setStyle} />

            <Input
              label="Custom prompt (optional)"
              placeholder="Guide the stylization..."
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
            />

            <Slider
              label={`Strength: ${strength.toFixed(1)}`}
              min={0.1}
              max={1}
              step={0.1}
              value={strength}
              onChange={(e) => setStrength(Number(e.target.value))}
            />

            <div className="flex items-center justify-between pt-2">
              <Badge variant="info">Est. cost: {formatTokens(estimatedCost)}</Badge>
              <Button onClick={handleSubmit} isLoading={submitting} disabled={!canSubmit}>
                Transform Image
              </Button>
            </div>
          </Card>
        </div>

        <div>
          {preview && resultUrl ? (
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
