import { Readable } from 'stream';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl as s3GetSignedUrl } from '@aws-sdk/s3-request-presigner';
import { config } from '../config';
import { createLogger } from '../config/logger';

const logger = createLogger('storage-service');

const DEFAULT_SIGNED_URL_EXPIRY = 3600; // 1 hour in seconds

class StorageService {
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly region: string;

  constructor() {
    this.bucket = config.s3BucketName;
    this.region = config.awsRegion;

    this.s3 = new S3Client({
      region: this.region,
      credentials: {
        accessKeyId: config.awsAccessKeyId,
        secretAccessKey: config.awsSecretAccessKey,
      },
    });

    logger.info('StorageService initialized', {
      bucket: this.bucket,
      region: this.region,
    });
  }

  async uploadToS3(buffer: Buffer, filename: string): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: filename,
      Body: buffer,
      ContentType: this.getContentType(filename),
    });

    await this.s3.send(command);

    const url = `https://${this.bucket}.s3.${this.region}.amazonaws.com/${filename}`;

    logger.info('File uploaded to S3', { filename, url });

    return url;
  }

  async getSignedUrl(
    key: string,
    expiresIn: number = DEFAULT_SIGNED_URL_EXPIRY,
  ): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    const signedUrl = await s3GetSignedUrl(this.s3, command, { expiresIn });

    logger.debug('Signed URL generated', { key, expiresIn });

    return signedUrl;
  }

  async deleteObject(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    await this.s3.send(command);

    logger.info('Object deleted from S3', { key });
  }

  async deleteByUrl(s3Url: string): Promise<void> {
    try {
      const urlObj = new URL(s3Url);
      const key = decodeURIComponent(urlObj.pathname.replace(/^\//, ''));
      if (!key) return;
      await this.deleteObject(key);
    } catch (err) {
      logger.warn('Failed to delete S3 object by URL', {
        s3Url,
        error: (err as Error).message,
      });
    }
  }

  async getObjectStream(s3Url: string): Promise<Readable> {
    const urlObj = new URL(s3Url);
    const key = urlObj.pathname.replace(/^\//, '');
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
    const response = await this.s3.send(command);
    return response.Body as Readable;
  }

  async getSignedUrlForStoredUrl(
    s3Url: string,
    expiresIn: number = DEFAULT_SIGNED_URL_EXPIRY,
  ): Promise<string> {
    // Extract the key from a full S3 URL: https://bucket.s3.region.amazonaws.com/KEY
    const urlObj = new URL(s3Url);
    const key = urlObj.pathname.replace(/^\//, '');
    return this.getSignedUrl(key, expiresIn);
  }

  private getContentType(filename: string): string {
    const ext = filename.split('.').pop()?.toLowerCase();
    const mimeTypes: Record<string, string> = {
      png:  'image/png',
      jpg:  'image/jpeg',
      jpeg: 'image/jpeg',
      webp: 'image/webp',
      gif:  'image/gif',
      svg:  'image/svg+xml',
      mp4:  'video/mp4',
      mp3:  'audio/mpeg',
      wav:  'audio/wav',
      ogg:  'audio/ogg',
    };
    return mimeTypes[ext ?? ''] ?? 'application/octet-stream';
  }
}

export const storageService = new StorageService();
