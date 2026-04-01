'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Card } from '@/components/ui/Card';

const costTable = [
  { model: 'DALL-E 3', s512: 40, s1024: 80, s2048: 160 },
  { model: 'Stable Diffusion', s512: 15, s1024: 30, s2048: 60 },
  { model: 'Replicate', s512: 20, s1024: 40, s2048: 80 },
];

export default function TokenCostInfo() {
  const [open, setOpen] = useState(false);

  return (
    <Card className="overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-dark-200 hover:text-dark-50 transition-colors"
      >
        Token Cost Reference
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>

      {open && (
        <div className="px-4 pb-4">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-dark-600 text-dark-300">
                <th className="text-left py-2 font-medium">Model</th>
                <th className="text-right py-2 font-medium">512x512</th>
                <th className="text-right py-2 font-medium">1024x1024</th>
                <th className="text-right py-2 font-medium">2048x2048</th>
              </tr>
            </thead>
            <tbody>
              {costTable.map((row) => (
                <tr key={row.model} className="border-b border-dark-700">
                  <td className="py-2 font-medium">{row.model}</td>
                  <td className="py-2 text-right text-dark-200">{row.s512}</td>
                  <td className="py-2 text-right text-dark-200">{row.s1024}</td>
                  <td className="py-2 text-right text-dark-200">{row.s2048}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
