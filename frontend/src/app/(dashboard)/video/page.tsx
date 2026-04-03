'use client';

import { useState } from 'react';
import PageWrapper from '@/components/layout/PageWrapper';
import TextToVideoForm from '@/components/video/TextToVideoForm';
import ImageToVideoForm from '@/components/video/ImageToVideoForm';
import VideoJobsList from '@/components/video/VideoJobsList';
import { cn } from '@/utils/cn';

type Tab = 'text2video' | 'image2video';

const TABS: { id: Tab; label: string }[] = [
  { id: 'text2video',  label: 'Text to Video' },
  { id: 'image2video', label: 'Image to Video' },
];

export default function VideoPage() {
  const [activeTab, setActiveTab] = useState<Tab>('text2video');
  const [refreshKey, setRefreshKey] = useState(0);

  const handleSubmitted = () => setRefreshKey((k) => k + 1);

  return (
    <PageWrapper
      title="Video Generation"
      description="Generate videos from text prompts or images using AI."
    >
      {/* Tab bar */}
      <div className="flex border-b border-dark-600 mb-6">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'px-5 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
              activeTab === tab.id
                ? 'border-primary-500 text-primary-400'
                : 'border-transparent text-dark-300 hover:text-dark-100',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Form */}
      <div className="mb-10">
        {activeTab === 'text2video' ? (
          <TextToVideoForm onSubmitted={handleSubmitted} />
        ) : (
          <ImageToVideoForm onSubmitted={handleSubmitted} />
        )}
      </div>

      {/* Jobs list */}
      <div>
        <h2 className="text-lg font-semibold mb-4">My Video Jobs</h2>
        <VideoJobsList key={refreshKey} />
      </div>
    </PageWrapper>
  );
}
