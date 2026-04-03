import axios, { AxiosInstance } from 'axios';
import { IVideoProvider } from './IVideoProvider';
import { VideoGenerationRequest, VideoResult } from '../../types/video.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('kling-provider');

const KLING_API_BASE = 'https://api.klingai.com/v1';
const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 200;

interface KlingTask {
  task_id: string;
  task_status: 'submitted' | 'processing' | 'succeed' | 'failed';
  task_result?: {
    videos?: Array<{ id: string; url: string; duration: string }>;
  };
  task_status_msg?: string;
}

interface KlingResponse {
  code: number;
  message: string;
  data: KlingTask;
}

export class KlingProvider implements IVideoProvider {
  public readonly name = 'kling';
  public readonly supportedDurations = [5, 10];
  public readonly supportsImageInput = true;
  private readonly http: AxiosInstance;

  constructor(apiKey: string) {
    this.http = axios.create({
      baseURL: KLING_API_BASE,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  async generateVideo(request: VideoGenerationRequest): Promise<VideoResult> {
    try {
      logger.info('Starting Kling video generation', {
        model: request.model,
        jobType: request.jobType,
        duration: request.duration,
      });

      const duration = this.supportedDurations.includes(request.duration)
        ? String(request.duration)
        : '5';

      const aspectRatio = this.resolveAspectRatio(request.width, request.height);

      let taskId: string;

      if (request.jobType === 'image2video' && request.sourceImageUrl) {
        const { data: resp } = await this.http.post<KlingResponse>('/videos/image2video', {
          model: 'kling-v1-5',
          image_url: request.sourceImageUrl,
          prompt: request.prompt,
          duration,
          aspect_ratio: aspectRatio,
          mode: 'pro',
        });
        taskId = resp.data.task_id;
      } else {
        const { data: resp } = await this.http.post<KlingResponse>('/videos/text2video', {
          model: 'kling-v1-5',
          prompt: request.prompt,
          duration,
          aspect_ratio: aspectRatio,
          mode: 'pro',
        });
        taskId = resp.data.task_id;
      }

      logger.info('Kling task created', { taskId });

      const task = await this.pollForCompletion(taskId);
      const videoUrl = task.task_result?.videos?.[0]?.url;

      if (!videoUrl) {
        throw new Error('No video URL from Kling task result');
      }

      // Log the generated video URL
      logger.info('Kling video URL generated', { url: videoUrl, taskId });

      const buffer = await this.downloadVideo(videoUrl);

      return { videoUrl, buffer };
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail = error.response?.data?.message ?? error.message;
        logger.error('Kling API error', { status, detail });
        throw new Error(`Kling error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Kling video generation failed', { error: message });
      throw new Error(`Kling generation failed: ${message}`);
    }
  }

  private async pollForCompletion(taskId: string): Promise<KlingTask> {
    let attempts = 0;

    while (attempts < MAX_POLL_ATTEMPTS) {
      await this.sleep(POLL_INTERVAL_MS);
      attempts++;

      const { data: resp } = await this.http.get<KlingResponse>(`/videos/tasks/${taskId}`);
      const task = resp.data;

      logger.debug('Polling Kling task', { taskId, status: task.task_status, attempt: attempts });

      if (task.task_status === 'succeed') return task;
      if (task.task_status === 'failed') {
        throw new Error(`Kling task failed: ${task.task_status_msg ?? 'Unknown error'}`);
      }
    }

    throw new Error('Kling task timed out');
  }

  private async downloadVideo(url: string): Promise<Buffer> {
    const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 120000 });
    return Buffer.from(response.data);
  }

  private resolveAspectRatio(width: number, height: number): string {
    if (height > width) return '9:16';
    if (width === height) return '1:1';
    return '16:9';
  }

  supportedStyles(): string[] {
    return ['cinematic', 'anime', 'photorealistic', 'slow-motion', 'timelapse'];
  }

  supportedResolutions() {
    return [
      { width: 1280, height: 720, label: 'HD 16:9' },
      { width: 720, height: 1280, label: 'Portrait 9:16' },
      { width: 1080, height: 1080, label: 'Square 1:1' },
    ];
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
