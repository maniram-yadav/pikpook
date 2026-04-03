import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';
import os from 'os';
import axios from 'axios';
import { createLogger } from '../config/logger';

const logger = createLogger('ffmpeg-service');

export type VideoEffect =
  | 'none'
  | 'zoom-in'
  | 'zoom-out'
  | 'pan-left'
  | 'pan-right'
  | 'pan-up'
  | 'pan-down'
  | 'fade-in'
  | 'fade-out'
  | 'ken-burns';

interface MergeOptions {
  imageUrl: string;   // HTTP URL (signed S3)
  audioUrl: string;   // HTTP URL (signed S3)
  effect: VideoEffect;
  outputPath: string;
  onProgress?: (pct: number) => void;
}

/** Download URL to a local temp file, return its path */
async function downloadToTemp(url: string, ext: string): Promise<string> {
  const dest = path.join(os.tmpdir(), `scene-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`);
  const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 60000 });
  fs.writeFileSync(dest, Buffer.from(response.data));
  return dest;
}

/** Get audio duration in seconds using ffprobe */
export function getAudioDuration(filePath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, meta) => {
      if (err) return reject(err);
      const dur = meta?.format?.duration;
      if (dur == null) return reject(new Error('Could not read audio duration'));
      resolve(dur);
    });
  });
}

/**
 * Build the vf (video filter) string for the chosen effect.
 * The filter animates over `duration` seconds at 25 fps.
 */
function buildVideoFilter(effect: VideoEffect, duration: number): string {
  const fps = 25;
  const totalFrames = Math.ceil(duration * fps);
  // t = current time in seconds (0 → duration)
  // n = frame number (0 → totalFrames-1)

  switch (effect) {
    case 'zoom-in':
      // Slowly zoom from 1× to 1.3×, always centred
      return (
        `scale=8000:-1,` +
        `zoompan=z='min(zoom+0.0015,1.3)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=1920x1080:fps=${fps},` +
        `scale=1920:1080`
      );

    case 'zoom-out':
      // Start at 1.3× and slowly zoom back to 1×
      return (
        `scale=8000:-1,` +
        `zoompan=z='if(eq(on,1),1.3,max(zoom-0.0015,1))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=1920x1080:fps=${fps},` +
        `scale=1920:1080`
      );

    case 'pan-left':
      // Pan from right edge to left edge
      return (
        `scale=8000:-1,` +
        `zoompan=z=1.2:x='iw-(iw/zoom)-(iw-(iw/zoom))*on/${totalFrames}':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=1920x1080:fps=${fps},` +
        `scale=1920:1080`
      );

    case 'pan-right':
      // Pan from left edge to right edge
      return (
        `scale=8000:-1,` +
        `zoompan=z=1.2:x='(iw-(iw/zoom))*on/${totalFrames}':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=1920x1080:fps=${fps},` +
        `scale=1920:1080`
      );

    case 'pan-up':
      return (
        `scale=8000:-1,` +
        `zoompan=z=1.2:x='iw/2-(iw/zoom/2)':y='ih-(ih/zoom)-(ih-(ih/zoom))*on/${totalFrames}':d=${totalFrames}:s=1920x1080:fps=${fps},` +
        `scale=1920:1080`
      );

    case 'pan-down':
      return (
        `scale=8000:-1,` +
        `zoompan=z=1.2:x='iw/2-(iw/zoom/2)':y='(ih-(ih/zoom))*on/${totalFrames}':d=${totalFrames}:s=1920x1080:fps=${fps},` +
        `scale=1920:1080`
      );

    case 'fade-in':
      return `scale=1920:1080,fade=t=in:st=0:d=1.5`;

    case 'fade-out':
      return `scale=1920:1080,fade=t=out:st=${Math.max(0, duration - 1.5)}:d=1.5`;

    case 'ken-burns':
      // Combined zoom-in + gentle pan right — classic Ken Burns
      return (
        `scale=8000:-1,` +
        `zoompan=z='min(zoom+0.001,1.25)':x='(iw-(iw/zoom))*on/${totalFrames}':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=1920x1080:fps=${fps},` +
        `scale=1920:1080`
      );

    case 'none':
    default:
      return `scale=1920:1080`;
  }
}

export async function mergeImageAndAudio(opts: MergeOptions): Promise<void> {
  const { imageUrl, audioUrl, effect, outputPath, onProgress } = opts;

  // Download both assets to temp files
  logger.info('Downloading assets for merge', { effect });
  const [imagePath, audioPath] = await Promise.all([
    downloadToTemp(imageUrl, 'jpg'),
    downloadToTemp(audioUrl, 'mp3'),
  ]);

  try {
    const duration = await getAudioDuration(audioPath);
    logger.info('Audio duration resolved', { duration });

    const vf = buildVideoFilter(effect, duration);

    await new Promise<void>((resolve, reject) => {
      ffmpeg()
        .input(imagePath)
        .inputOptions(['-loop 1'])                   // loop the still image
        .input(audioPath)
        .outputOptions([
          `-vf ${vf}`,
          '-c:v libx264',
          '-preset fast',
          '-crf 22',
          '-c:a aac',
          '-b:a 192k',
          '-shortest',                               // stop when audio ends
          '-pix_fmt yuv420p',
          '-movflags +faststart',
          `-t ${duration}`,
        ])
        .output(outputPath)
        .on('progress', (info) => {
          if (onProgress && info.percent != null) {
            onProgress(Math.min(99, Math.round(info.percent)));
          }
        })
        .on('end', () => {
          logger.info('FFmpeg merge complete', { outputPath });
          resolve();
        })
        .on('error', (err) => {
          logger.error('FFmpeg merge error', { error: err.message });
          reject(err);
        })
        .run();
    });
  } finally {
    // Clean up temp files
    for (const f of [imagePath, audioPath]) {
      try { fs.unlinkSync(f); } catch { /* ignore */ }
    }
  }
}
