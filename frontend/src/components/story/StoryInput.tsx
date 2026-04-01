'use client';

interface StoryInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export default function StoryInput({ value, onChange, error }: StoryInputProps) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1.5">Your Story</label>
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
