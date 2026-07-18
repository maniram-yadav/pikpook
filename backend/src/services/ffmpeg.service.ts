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

  // Fit the image inside the canvas without stretching it, padding any
  // leftover space with black bars (letterbox/pillarbox).
  const fitFilter =
    `scale=${outWidth}:${outHeight}:force_original_aspect_ratio=decrease,` +
    `pad=${outWidth}:${outHeight}:(ow-iw)/2:(oh-ih)/2:color=black`;

  switch (effect) {
    case 'zoom-in':
      // Slowly zoom from 1× to 1.3×, always centred
      return (
        `scale=8000:-1,` +
        `zoompan=z='min(zoom+0.0015,1.3)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=${size}:fps=${fps},` +
        scaleOut
      );

    case 'zoom-out':
      // Start at 1.3× and slowly zoom back to 1×
      return (
        `scale=8000:-1,` +
        `zoompan=z='if(eq(on,1),1.3,max(zoom-0.0015,1))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=${size}:fps=${fps},` +
        scaleOut
      );

    case 'pan-left':
      // Pan from right edge to left edge
      return (
        `scale=8000:-1,` +
        `zoompan=z=1.2:x='iw-(iw/zoom)-(iw-(iw/zoom))*on/${totalFrames}':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=${size}:fps=${fps},` +
        scaleOut
      );

    case 'pan-right':
      // Pan from left edge to right edge
      return (
        `scale=8000:-1,` +
        `zoompan=z=1.2:x='(iw-(iw/zoom))*on/${totalFrames}':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=${size}:fps=${fps},` +
        scaleOut
      );

    case 'pan-up':
      return (
        `scale=8000:-1,` +
        `zoompan=z=1.2:x='iw/2-(iw/zoom/2)':y='ih-(ih/zoom)-(ih-(ih/zoom))*on/${totalFrames}':d=${totalFrames}:s=${size}:fps=${fps},` +
        scaleOut
      );

    case 'pan-down':
      return (
        `scale=8000:-1,` +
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
        `scale=8000:-1,` +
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
      const filters: string[] = [];
      let prevVideo = '[0:v]';
      let prevAudio = '[0:a]';
      let cumDur = durations[0];

      for (let i = 1; i < N; i++) {
        const isLast = i === N - 1;
        const outV = isLast ? '[vout]' : `[v${i}]`;
        const outA = isLast ? '[aout]' : `[a${i}]`;
        const offset = Math.max(0, cumDur - T);

        filters.push(
          `${prevVideo}[${i}:v]xfade=transition=${transition}:duration=${T}:offset=${offset.toFixed(3)}${outV}`,
        );
        filters.push(`${prevAudio}[${i}:a]acrossfade=d=${T}${outA}`);

        cumDur += durations[i] - T;
        prevVideo = outV;
        prevAudio = outA;
      }

      filterComplex = filters.join(';');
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

/**
 * Merge multiple images with a single audio track. Each image gets an equal
 * share of the total audio duration. Approach: render each image to a silent
 * clip first, then concat all clips and mux in the audio. This is more
 * reliable than a single complex filtergraph when zoompan/concat interact.
 */
export async function mergeImagesWithAudio(opts: MultiMergeOptions): Promise<void> {
  const { imageUrls, audioUrl, effect, outputPath, onProgress } = opts;

  if (imageUrls.length === 0) throw new Error('At least one image is required');
  if (imageUrls.length === 1) {
    return mergeImageAndAudio({ imageUrl: imageUrls[0], audioUrl, effect, outputPath, onProgress });
  }

  logger.info('Downloading assets for multi-image merge', { imageCount: imageUrls.length, effect });
  const imagePaths = await Promise.all(imageUrls.map((u) => downloadToTemp(u, 'jpg')));
  const audioPath  = await downloadToTemp(audioUrl, 'mp3');
  const clipPaths: string[] = [];

  try {
    const totalDuration = await getAudioDuration(audioPath);
    const perImage = totalDuration / imageUrls.length;
    logger.info('Multi-image merge timing', { totalDuration, perImage, imageCount: imageUrls.length });

    // Derive the output canvas from the first image's aspect ratio and reuse
    // it for every clip — concat requires all inputs to share one resolution.
    const dimensions = computeOutputDimensions(await getImageDimensions(imagePaths[0]));
    logger.info('Multi-image merge output canvas', { dimensions });

    // Pass 1 — render each image to a silent clip
    for (let i = 0; i < imagePaths.length; i++) {
      const clipPath = path.join(
        os.tmpdir(),
        `clip-${Date.now()}-${Math.random().toString(36).slice(2)}-${i}.mp4`,
      );
      await renderStillToClip({ imagePath: imagePaths[i], duration: perImage, effect, outputPath: clipPath, dimensions });
      clipPaths.push(clipPath);
      // Spread 5 % → 65 % across per-clip rendering
      onProgress?.(Math.round(5 + ((i + 1) / imagePaths.length) * 60));
    }

    // Pass 2 — concat all clips and mux audio
    await new Promise<void>((resolve, reject) => {
      const cmd = ffmpeg();
      clipPaths.forEach((p) => cmd.input(p));
      cmd.input(audioPath);

      const n = clipPaths.length;
      const concatInputs = clipPaths.map((_, i) => `[${i}:v]`).join('');
      const filterComplex = `${concatInputs}concat=n=${n}:v=1:a=0[vout]`;

      cmd
        .complexFilter(filterComplex)
        .outputOptions([
          '-map [vout]',
          `-map ${n}:a`,
          '-c:v libx264',
          '-preset fast',
          '-crf 22',
          '-c:a aac',
          '-b:a 192k',
          '-pix_fmt yuv420p',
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
    for (const f of [...imagePaths, ...clipPaths, audioPath]) {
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
    for (const f of [imagePath, audioPath]) {
      try { fs.unlinkSync(f); } catch { /* ignore */ }
    }
  }
}
