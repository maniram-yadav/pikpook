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

const RETRYABLE_ERROR_CODES = new Set(['ECONNRESET', 'ETIMEDOUT', 'ECONNABORTED', 'EPIPE']);

function isRetryableError(error: unknown): boolean {
  const code = (error as { code?: string })?.code;
  const message = error instanceof Error ? error.message : String(error);
  return (code != null && RETRYABLE_ERROR_CODES.has(code)) || /socket hang up/i.test(message);
}

/** Retry `fn` on transient network errors (e.g. "socket hang up") with exponential backoff. */
async function withRetry<T>(fn: () => Promise<T>, opts: { attempts: number; label: string }): Promise<T> {
  const { attempts, label } = opts;
  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt === attempts || !isRetryableError(error)) throw error;

      const delayMs = 500 * 2 ** (attempt - 1);
      const msg = error instanceof Error ? error.message : String(error);
      logger.warn('Retrying after transient network error', { label, attempt, attempts, delayMs, error: msg });
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw lastError;
}

/** Download URL to a local temp file, return its path */
async function downloadToTemp(url: string, ext: string): Promise<string> {
  const dest = path.join(os.tmpdir(), `scene-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`);
  const response = await withRetry(
    () => axios.get(url, { responseType: 'arraybuffer', timeout: 60000 }),
    { attempts: 3, label: 'downloadToTemp' },
  );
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

interface Dimensions {
  width: number;
  height: number;
}

/** Read the pixel dimensions of an image file using ffprobe */
export function getImageDimensions(filePath: string): Promise<Dimensions> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, meta) => {
      if (err) return reject(err);
      const stream = meta?.streams?.find((s) => s.width && s.height);
      if (!stream?.width || !stream?.height) return reject(new Error('Could not read image dimensions'));
      resolve({ width: stream.width, height: stream.height });
    });
  });
}

/**
 * Derive the output video canvas from the source image's aspect ratio,
 * capping the longer side at 1920px. libx264 requires even dimensions.
 */
export function computeOutputDimensions({ width, height }: Dimensions): Dimensions {
  const maxSide = 1920;
  let outWidth: number;
  let outHeight: number;

  if (width >= height) {
    outWidth = maxSide;
    outHeight = Math.round((maxSide * height) / width);
  } else {
    outHeight = maxSide;
    outWidth = Math.round((maxSide * width) / height);
  }

  outWidth = outWidth % 2 === 0 ? outWidth : outWidth + 1;
  outHeight = outHeight % 2 === 0 ? outHeight : outHeight + 1;

  return { width: outWidth, height: outHeight };
}

/**
 * Build the vf (video filter) string for the chosen effect.
 * The filter animates over `duration` seconds at 25 fps, rendering onto a
 * canvas that matches the source image's aspect ratio (`outWidth`x`outHeight`).
 */
function buildVideoFilter(effect: VideoEffect, duration: number, { width: outWidth, height: outHeight }: Dimensions): string {
  const fps = 25;
  const totalFrames = Math.ceil(duration * fps);
  const size = `${outWidth}x${outHeight}`;
  const scaleOut = `scale=${outWidth}:${outHeight}`;
  // t = current time in seconds (0 → duration)
  // n = frame number (0 → totalFrames-1)

  // Pre-scale width fed into zoompan. Only needs to be large enough to stay
  // sharp at the highest zoom level used below (max 1.3×) at 1920 output
  // width — 2560 gives comfortable headroom. The previous 8000 forced
  // zoompan to process ~10x more pixels per frame than necessary, which
  // was the single biggest cost in these effects.
  const preScale = 2560;

  // Fit the image inside the 1920x1080 canvas without stretching it,
  // padding any leftover space with black bars (letterbox/pillarbox).
  const fitFilter =
    `scale=${outWidth}:${outHeight}:force_original_aspect_ratio=decrease,` +
    `pad=${outWidth}:${outHeight}:(ow-iw)/2:(oh-ih)/2:color=black`;

  switch (effect) {
    case 'zoom-in':
      // Slowly zoom from 1× to 1.3×, always centred
      return (
        `scale=${preScale}:-1,` +
        `zoompan=z='min(zoom+0.0015,1.3)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=${size}:fps=${fps},` +
        scaleOut
      );

    case 'zoom-out':
      // Start at 1.3× and slowly zoom back to 1×
      return (
        `scale=${preScale}:-1,` +
        `zoompan=z='if(eq(on,1),1.3,max(zoom-0.0015,1))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=${size}:fps=${fps},` +
        scaleOut
      );

    case 'pan-left':
      // Pan from right edge to left edge
      return (
        `scale=${preScale}:-1,` +
        `zoompan=z=1.2:x='iw-(iw/zoom)-(iw-(iw/zoom))*on/${totalFrames}':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=${size}:fps=${fps},` +
        `scale=1920:1080`
      );

    case 'pan-right':
      // Pan from left edge to right edge
      return (
        `scale=${preScale}:-1,` +
        `zoompan=z=1.2:x='(iw-(iw/zoom))*on/${totalFrames}':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=${size}:fps=${fps},` +
        scaleOut
      );

    case 'pan-up':
      return (
        `scale=${preScale}:-1,` +
        `zoompan=z=1.2:x='iw/2-(iw/zoom/2)':y='ih-(ih/zoom)-(ih-(ih/zoom))*on/${totalFrames}':d=${totalFrames}:s=${size}:fps=${fps},` +
        scaleOut
      );

    case 'pan-down':
      return (
        `scale=${preScale}:-1,` +
        `zoompan=z=1.2:x='iw/2-(iw/zoom/2)':y='(ih-(ih/zoom))*on/${totalFrames}':d=${totalFrames}:s=${size}:fps=${fps},` +
        scaleOut
      );

    case 'fade-in':
      return `${fitFilter},fade=t=in:st=0:d=1.5`;

    case 'fade-out':
      return `${fitFilter},fade=t=out:st=${Math.max(0, duration - 1.5)}:d=1.5`;

    case 'ken-burns':
      // Combined zoom-in + gentle pan right — classic Ken Burns
      return (
        `scale=${preScale}:-1,` +
        `zoompan=z='min(zoom+0.001,1.25)':x='(iw-(iw/zoom))*on/${totalFrames}':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=${size}:fps=${fps},` +
        scaleOut
      );

    case 'none':
    default:
      return fitFilter;
  }
}

export type TransitionEffect =
  | 'none'
  | 'fade'
  | 'fadeblack'
  | 'fadewhite'
  | 'dissolve'
  | 'wipeleft'
  | 'wiperight'
  | 'wipeup'
  | 'wipedown'
  | 'slideleft'
  | 'slideright';

/**
 * Concatenate multiple local MP4 files into one with optional xfade transitions.
 */
export async function concatenateVideos(opts: {
  videoPaths: string[];
  transition: TransitionEffect;
  transitionDuration: number;
  outputPath: string;
  onProgress?: (pct: number) => void;
}): Promise<void> {
  const { videoPaths, transition, transitionDuration, outputPath, onProgress } = opts;

  if (videoPaths.length === 0) throw new Error('No video paths provided');

  if (videoPaths.length === 1) {
    fs.copyFileSync(videoPaths[0], outputPath);
    onProgress?.(100);
    return;
  }

  const N = videoPaths.length;
  const durations = await Promise.all(videoPaths.map((p) => getAudioDuration(p)));
  logger.info('Clip durations resolved for concatenation', { durations });

  await new Promise<void>((resolve, reject) => {
    const cmd = ffmpeg();
    videoPaths.forEach((p) => cmd.input(p));

    let filterComplex: string;

    if (transition === 'none') {
      const segments = videoPaths.map((_, i) => `[${i}:v][${i}:a]`).join('');
      filterComplex = `${segments}concat=n=${N}:v=1:a=1[vout][aout]`;
    } else {
      const T = transitionDuration;

      // Video — xfade blends the shared frames between adjacent clips,
      // which is what actually produces the visual transition.
      const videoFilters: string[] = [];
      let prevVideo = '[0:v]';
      let cumDur = durations[0];

      for (let i = 1; i < N; i++) {
        const isLast = i === N - 1;
        const outV = isLast ? '[vout]' : `[v${i}]`;
        const offset = Math.max(0, cumDur - T);

        videoFilters.push(
          `${prevVideo}[${i}:v]xfade=transition=${transition}:duration=${T}:offset=${offset.toFixed(3)}${outV}`,
        );

        cumDur += durations[i] - T;
        prevVideo = outV;
      }

      // Audio — hard-cut concatenation instead of acrossfade. Crossfading
      // two different narration tracks plays both simultaneously for the
      // transition window, which sounds like overlapping/garbled speech.
      // Instead, trim the same `T` seconds the video transition borrows off
      // the tail of every clip but the last, then concatenate back-to-back
      // with no blending — this keeps audio in sync with the shortened
      // video timeline while only ever playing one clip's audio at a time.
      const audioFilters: string[] = [];
      const audioLabels: string[] = [];
      for (let i = 0; i < N; i++) {
        const trimDur = i === N - 1 ? durations[i] : Math.max(0, durations[i] - T);
        const label = `a${i}`;
        audioFilters.push(`[${i}:a]atrim=0:${trimDur.toFixed(3)},asetpts=PTS-STARTPTS[${label}]`);
        audioLabels.push(`[${label}]`);
      }
      audioFilters.push(`${audioLabels.join('')}concat=n=${N}:v=0:a=1[aout]`);

      filterComplex = [...videoFilters, ...audioFilters].join(';');
    }

    cmd
      .complexFilter(filterComplex)
      .outputOptions([
        '-map [vout]',
        '-map [aout]',
        '-c:v libx264',
        '-preset fast',
        '-crf 22',
        '-c:a aac',
        '-b:a 192k',
        '-pix_fmt yuv420p',
        '-movflags +faststart',
      ])
      .output(outputPath)
      .on('start', (cmd) => {
        logger.info('[FFMPEG CMD] concatenate', { cmd });
      })
      .on('progress', (info) => {
        // info.percent is NaN for complex filtergraphs — guard before passing upstream
        if (onProgress && typeof info.percent === 'number' && !isNaN(info.percent)) {
          onProgress(Math.min(99, Math.round(info.percent)));
        }
      })
      .on('end', () => {
        logger.info('FFmpeg concatenation complete', { outputPath, clips: N });
        resolve();
      })
      .on('error', (err) => {
        logger.error('FFmpeg concatenation error', { error: err.message });
        reject(err);
      })
      .run();
  });
}

interface MultiMergeOptions {
  imageUrls: string[];  // signed HTTP URLs — rendered in order
  audioUrl: string;
  effect: VideoEffect;
  outputPath: string;
  onProgress?: (pct: number) => void;
}

/**
 * Render a single still image to a silent MP4 clip of the given duration.
 * Uses the same video effect as the single-image path.
 */
async function renderStillToClip(opts: {
  imagePath: string;
  duration: number;
  effect: VideoEffect;
  outputPath: string;
  dimensions: Dimensions;
}): Promise<void> {
  const { imagePath, duration, effect, outputPath, dimensions } = opts;
  const vf = buildVideoFilter(effect, duration, dimensions);
  logger.info('Rendering still image to clip', { imagePath, duration, effect, outputPath, vf });
  return new Promise<void>((resolve, reject) => {
    ffmpeg()
      .input(imagePath)
      .inputOptions(['-loop 1'])
      .outputOptions([
        `-vf ${vf},setsar=1`,
        '-c:v libx264',
        '-preset fast',
        '-crf 22',
        '-pix_fmt yuv420p',
        '-r 25',
        '-an',
        `-t ${duration.toFixed(3)}`,
      ])
      .output(outputPath)
      .on('start', (c) => logger.info('[FFMPEG CMD] still-to-clip', { cmd: c }))
      .on('end', () => resolve())
      .on('error', reject)
      .run();
  });
  
}

/** Run `fn` over `items` with at most `limit` calls in flight at once. */
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < items.length) {
      const current = nextIndex++;
      results[current] = await fn(items[current], current);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/**
 * Merge multiple images with a single audio track. Each image gets an equal
 * share of the total audio duration. Approach: render each image to a silent
 * clip first (in parallel — each clip is an independent CPU-bound encode),
 * then concat the clips via the concat demuxer with `-c:v copy` (no
 * re-encode, since every clip already shares the same codec/resolution/fps)
 * and mux in the audio.
 */
export async function mergeImagesWithAudio(opts: MultiMergeOptions): Promise<void> {
  const { imageUrls, audioUrl, effect, outputPath, onProgress } = opts;

  if (imageUrls.length === 0) throw new Error('At least one image is required');
  if (imageUrls.length === 1) {
    return mergeImageAndAudio({ imageUrl: imageUrls[0], audioUrl, effect, outputPath, onProgress });
  }

  logger.info('Downloading assets for multi-image merge', { imageCount: imageUrls.length, effect });
  const imagePaths = await Promise.all(imageUrls.map((u) => downloadToTemp(u, 'jpg')));
  logger.info('Downloaded assets for multi-image merge completed', { imageCount: imagePaths.length });
  const audioPath  = await downloadToTemp(audioUrl, 'mp3');
  logger.info('Downloaded audio for multi-image merge completed', { audioPath });
  let clipPaths: string[] = [];
  let listPath: string | undefined;

  try {
    const totalDuration = await getAudioDuration(audioPath);
    const perImage = totalDuration / imageUrls.length;
    logger.info('Multi-image merge timing', { totalDuration, perImage, imageCount: imageUrls.length });

    // Derive the output canvas from the first image's aspect ratio and reuse
    // it for every clip — concat requires all inputs to share one resolution.
    const dimensions = computeOutputDimensions(await getImageDimensions(imagePaths[0]));
    logger.info('Multi-image merge output canvas', { dimensions });

    // Pass 1 — render each image to a silent clip, several at once
    const concurrency = Math.max(1, Math.min(imagePaths.length, os.cpus().length));
    let completed = 0;
    logger.info('Rendering still images to silent clips', { concurrency, imageCount: imagePaths.length });
    clipPaths = await mapWithConcurrency(imagePaths, concurrency, async (imagePath, i) => {
      const clipPath = path.join(
        os.tmpdir(),
        `clip-${Date.now()}-${Math.random().toString(36).slice(2)}-${i}.mp4`,
      );
      await renderStillToClip({ imagePath, duration: perImage, effect, outputPath: clipPath, dimensions });
      completed += 1;
      // Spread 5 % → 65 % across per-clip rendering
      onProgress?.(Math.round(5 + (completed / imagePaths.length) * 60));
      return clipPath;
    });

    // Pass 2 — concat all clips (stream copy, no re-encode) and mux audio
    listPath = path.join(os.tmpdir(), `concat-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`);
    const listContent = clipPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n');
    fs.writeFileSync(listPath, listContent);

    logger.info('Created concat list for multi-image merge', { listPath });
    // Pass 2 — concat all clips and mux audio
    await new Promise<void>((resolve, reject) => {
      ffmpeg()
        .input(listPath as string)
        .inputOptions(['-f concat', '-safe 0'])
        .input(audioPath)
        .outputOptions([
          '-map 0:v:0',
          '-map 1:a:0',
          '-c:v copy',
          '-c:a aac',
          '-b:a 192k',
          '-movflags +faststart',
          `-t ${totalDuration.toFixed(3)}`,
        ])
        .output(outputPath)
        .on('start', (c) => logger.info('[FFMPEG CMD] multi-merge concat+audio', { cmd: c }))
        .on('progress', (info) => {
          if (onProgress && typeof info.percent === 'number' && !isNaN(info.percent)) {
            // Map ffmpeg 0–100 % into 65 %–95 % range
            onProgress(Math.round(65 + (info.percent / 100) * 30));
          }
        })
        .on('end', () => { logger.info('FFmpeg multi-image merge complete', { outputPath }); resolve(); })
        .on('error', (err) => { logger.error('FFmpeg multi-image merge error', { error: err.message }); reject(err); })
        .run();
    });
  } finally {
    logger.info('Cleaning up temp files for multi-image merge', { imagePaths, clipPaths, audioPath, listPath });
    const cleanupFiles = [...imagePaths, ...clipPaths.filter(Boolean), audioPath];
    if (listPath) cleanupFiles.push(listPath);
    for (const f of cleanupFiles) {
      try { fs.unlinkSync(f); } catch { /* ignore */ }
    }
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
    const dimensions = computeOutputDimensions(await getImageDimensions(imagePath));
    logger.info('Audio duration resolved', { duration, dimensions });

    const vf = buildVideoFilter(effect, duration, dimensions);

    await new Promise<void>((resolve, reject) => {
      ffmpeg()
        .input(imagePath)
        .inputOptions(['-loop 1'])                   // loop the still image
        .input(audioPath)
        .outputOptions([
          `-vf ${vf}`,
          '-c:v libx264',
          '-preset veryfast',
          '-crf 22',
          '-c:a aac',
          '-b:a 192k',
          '-shortest',                               // stop when audio ends
          '-pix_fmt yuv420p',
          '-movflags +faststart',
          `-t ${duration}`,
        ])
        .output(outputPath)
        .on('start', (cmd) => {
          logger.info('[FFMPEG CMD] merge', { cmd });
        })
        .on('progress', (info) => {
          if (onProgress && typeof info.percent === 'number' && !isNaN(info.percent)) {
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
    logger.info('Cleaning up temp files for merge', { imagePath, audioPath });
    for (const f of [imagePath, audioPath]) {
      try { fs.unlinkSync(f); } catch { /* ignore */ }
    }
  }
}
