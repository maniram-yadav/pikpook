'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import ImageToVideoForm from './ImageToVideoForm';

interface VideoModalProps {
  open: boolean;
  onClose: () => void;
  sourceImageUrl: string;
  initialPrompt: string;
}

export default function VideoModal({ open, onClose, sourceImageUrl, initialPrompt }: VideoModalProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative bg-dark-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-dark-600">
          <h2 className="text-sm font-semibold">Generate Video from Image</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-dark-700/80 hover:bg-dark-600 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4">
          <ImageToVideoForm
            sourceImageUrl={sourceImageUrl}
            initialPrompt={initialPrompt}
            onSubmitted={onClose}
          />
        </div>
      </div>
    </div>
  );
}
