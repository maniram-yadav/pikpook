'use client';

import { useState, useRef } from 'react';

interface CompareSliderProps {
  originalUrl: string;
  styledUrl: string;
}

export default function CompareSlider({ originalUrl, styledUrl }: CompareSliderProps) {
  const [position, setPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(0, Math.min(100, x)));
  };

  return (
    <div>
      <label className="block text-sm font-medium mb-2">Before / After</label>
      <div
        ref={containerRef}
        className="relative w-full aspect-square rounded-xl overflow-hidden cursor-col-resize select-none"
        onMouseMove={handleMouseMove}
      >
        {/* Styled (full background) */}
        <img src={styledUrl} alt="Styled" className="absolute inset-0 w-full h-full object-cover" />

        {/* Original (clipped) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ width: `${position}%` }}
        >
          <img
            src={originalUrl}
            alt="Original"
            className="w-full h-full object-cover"
            style={{ width: containerRef.current?.offsetWidth || '100%' }}
          />
        </div>

        {/* Divider */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg">
            <span className="text-dark-900 text-xs font-bold">&harr;</span>
          </div>
        </div>

        {/* Labels */}
        <div className="absolute top-3 left-3 bg-dark-800/80 px-2 py-1 rounded text-xs font-medium">
          Original
        </div>
        <div className="absolute top-3 right-3 bg-dark-800/80 px-2 py-1 rounded text-xs font-medium">
          Styled
        </div>
      </div>
    </div>
  );
}
