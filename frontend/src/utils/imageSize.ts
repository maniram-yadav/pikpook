export interface PresetSize {
  name: string;
  width: number;
  height: number;
}

export const presetSizes: PresetSize[] = [
  { name: 'Square 1:1', width: 1024, height: 1024 },
  { name: 'Widescreen 9:16', width: 720, height: 1280 },
  { name: 'Widescreen 16:9', width: 1280, height: 720 },
  { name: 'Portrait 2:3', width: 768, height: 1152 },
  { name: 'Landscape 3:2', width: 1152, height: 768 },
  
];

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
}

export function calculateAspectRatio(width: number, height: number): string {
  const divisor = gcd(width, height);
  return `${width / divisor}:${height / divisor}`;
}
