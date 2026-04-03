'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface StoryInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export default function StoryInput({ value, onChange, error }: StoryInputProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="block text-sm font-medium">Your Story</label>
        {value && (
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1 text-xs text-dark-400 hover:text-dark-100 transition-colors"
            title="Copy full story text"
          >
            {copied
              ? <><Check className="h-3.5 w-3.5 text-green-400" /><span className="text-green-400">Copied!</span></>
              : <><Copy className="h-3.5 w-3.5" /><span>Copy</span></>
            }
          </button>
        )}
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste or write your story here... (up to 10,000 characters)"
        rows={10}
        maxLength={10000}
        className="w-full rounded-lg bg-dark-800 border border-dark-500 px-4 py-3 text-sm text-dark-50 placeholder-dark-300 focus:border-primary-500 focus:outline-none resize-none"
      />
      <div className="flex justify-between mt-1">
        {error && <p className="text-xs text-red-400">{error}</p>}
        <p className="text-xs text-dark-400 ml-auto">{value.length}/10,000</p>
      </div>
    </div>
  );
}
