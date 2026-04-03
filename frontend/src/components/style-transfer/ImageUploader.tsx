'use client';

import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import imageCompression from 'browser-image-compression';
import { Upload, X } from 'lucide-react';
import { cn } from '@/utils/cn';

interface ImageUploaderProps {
  file: File | null;
  preview: string | null;
  onFileChange: (file: File | null, preview: string | null) => void;
}

export default function ImageUploader({ file, preview, onFileChange }: ImageUploaderProps) {
  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const raw = acceptedFiles[0];
      if (!raw) return;

      const compressed = await imageCompression(raw, {
        maxSizeMB: 2,
        maxWidthOrHeight: 2048,
        useWebWorker: true,
      });

      const url = URL.createObjectURL(compressed);
      onFileChange(compressed, url);
    },
    [onFileChange],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'] },
    maxSize: 10 * 1024 * 1024,
    maxFiles: 1,
  });

  const handleRemove = () => {
    if (preview) URL.revokeObjectURL(preview);
    onFileChange(null, null);
  };

  if (preview) {
    return (
      <div className="relative">
        <img src={preview} alt="Upload preview" className="w-full rounded-lg object-contain max-h-80" />
        <button
          onClick={handleRemove}
          className="absolute top-2 right-2 p-1.5 bg-dark-800/80 rounded-full hover:bg-dark-700 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div
      {...getRootProps()}
      className={cn(
        'border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors',
        isDragActive ? 'border-primary-500 bg-primary-500/5' : 'border-dark-500 hover:border-dark-300',
      )}
    >
      <input {...getInputProps()} />
      <Upload className="h-8 w-8 mx-auto text-dark-300 mb-3" />
      <p className="text-sm text-dark-200">Drag & drop an image, or click to select</p>
      <p className="text-xs text-dark-400 mt-1">JPEG, PNG, WebP up to 10MB</p>
    </div>
  );
}
