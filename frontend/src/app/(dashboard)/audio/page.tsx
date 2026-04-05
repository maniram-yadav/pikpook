'use client';

import { useState } from 'react';
import PageWrapper from '@/components/layout/PageWrapper';
import TextToAudioForm from '@/components/audio/TextToAudioForm';
import AudioJobsList from '@/components/audio/AudioJobsList';

export default function AudioPage() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <PageWrapper
      title="Text to Audio"
      description="Convert text to natural speech using AI voices."
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        <div>
          <h2 className="text-base font-semibold mb-4">Generate Audio</h2>
          <TextToAudioForm onSubmitted={() => setRefreshKey((k) => k + 1)} />
        </div>

        <div>
          <h2 className="text-base font-semibold mb-4">Quick Guide</h2>
          <div className="space-y-3 text-sm text-dark-300 leading-relaxed">
            <div className="bg-dark-800 border border-dark-600 rounded-lg p-4 space-y-2">
              <p className="font-medium text-dark-100">Providers</p>
              <p><span className="text-primary-400">OpenAI TTS</span> — Fast, natural voices. Best for short content. Supports speed control.</p>
              <p><span className="text-primary-400">ElevenLabs</span> — Most expressive, studio-quality. Best emotion control via voice settings.</p>
              <p><span className="text-primary-400">Google TTS</span> — Wide range of Neural2/Wavenet voices. Good speed &amp; pitch control.</p>
            </div>
            <div className="bg-dark-800 border border-dark-600 rounded-lg p-4 space-y-2">
              <p className="font-medium text-dark-100">Tips</p>
              <p>Add punctuation for natural pauses. Use commas and periods to control pacing.</p>
              <p>Emotion modifies voice settings per provider — results vary by voice.</p>
              <p>Generated audio is saved to S3 and available for download anytime.</p>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">My Audio Jobs</h2>
        <AudioJobsList key={refreshKey} refreshKey={refreshKey} />
      </div>
    </PageWrapper>
  );
}
