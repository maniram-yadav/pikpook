/** Format seconds → "m:ss" (e.g. 65 → "1:05", 9 → "0:09") */
export function formatDuration(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
