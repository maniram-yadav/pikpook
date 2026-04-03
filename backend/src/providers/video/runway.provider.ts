import axios, { AxiosInstance } from 'axios';
import { IVideoProvider } from './IVideoProvider';
import { VideoGenerationRequest, VideoResult } from '../../types/video.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('runway-provider');

const RUNWAY_API_BASE = 'https://api.dev.runwayml.com/v1';
const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 200;

interface RunwayTask {
  id: string;
  status: 'PENDING' | 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED';
  output?: string[];
  failure?: string;
  progress?: number;
}

export class RunwayProvider implements IVideoProvider {
  public readonly name = 'runway';
  public readonly supportedDurations = [5, 10];
  public readonly supportsImageInput = true;
  private readonly http: AxiosInstance;

  constructor(apiKey: string) {
    this.http = axios.create({
      baseURL: RUNWAY_API_BASE,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-Runway-Version': '2024-11-06',
      },
      timeout: 30000,
    });
  }

  async generateVideo(request: VideoGenerationRequest): Promise<VideoResult> {
    try {
      logger.info('Starting Runway video generation', {
        model: request.model,
        jobType: request.jobType,
        duration: request.duration,
      });

      const duration = this.supportedDurations.includes(request.duration)
        ? request.duration
        : 5;

      const ratio = this.resolveRatio(request.width, request.height);

      let taskId: string;

      if (request.jobType === 'image2video' && request.sourceImageUrl) {
        const { data } = await this.http.post('/image_to_video', {
          model: 'gen3a_turbo',
          promptImage: request.sourceImageUrl,
          promptText: request.prompt,
          duration,
          watermark: false,
          ratio,
        });
        taskId = data.id;
      } else {
        const { data } = await this.http.post('/text_to_video', {
          model: 'gen3a_turbo',
          promptText: request.prompt,
          duration,
          watermark: false,
          ratio,
        });
        taskId = data.id;
      }

      logger.info('Runway task created', { taskId });

      const task = await this.pollForCompletion(taskId);
      const videoUrl = task.output?.[0];

      if (!videoUrl) {
        throw new Error('No output URL from Runway task');
      }

      // Log the generated video URL
      logger.info('Runway video URL generated', { url: videoUrl, taskId });

      const buffer = await this.downloadVideo(videoUrl);

      return { videoUrl, buffer };
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail = error.response?.data?.message ?? error.message;
        logger.error('Runway API error', { status, detail });
        throw new Error(`Runway error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Runway video generation failed', { error: message });
      throw new Error(`Runway generation failed: ${message}`);
    }
  }

  private async pollForCompletion(taskId: string): Promise<RunwayTask> {
    let attempts = 0;

    while (attempts < MAX_POLL_ATTEMPTS) {
      await this.sleep(POLL_INTERVAL_MS);
      attempts++;

      const { data: task } = await this.http.get<RunwayTask>(`/tasks/${taskId}`);

      logger.debug('Polling Runway task', { taskId, status: task.status, attempt: attempts });

      if (task.status === 'SUCCEEDED') return task;
      if (task.status === 'FAILED' || task.status === 'CANCELLED') {
        throw new Error(`Runway task ${task.status}: ${task.failure ?? 'Unknown error'}`);
      }
    }

    throw new Error('Runway task timed out');
  }

  private async downloadVideo(url: string): Promise<Buffer> {
    const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 120000 });
    return Buffer.from(response.data);
  }

  private resolveRatio(width: number, height: number): string {
    if (height > width) return '720:1280';
    if (width === height) return '1080:1080';
    return '1280:720';
  }

  supportedStyles(): string[] {
    return ['cinematic', 'photorealistic', 'anime', 'documentary', '3d-render'];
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
