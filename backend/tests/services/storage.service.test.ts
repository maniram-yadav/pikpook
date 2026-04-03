import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// Mock AWS SDK modules before importing the service
// Keep real command constructors so .input is accessible; only mock S3Client
jest.mock('@aws-sdk/client-s3', () => {
  const actual = jest.requireActual('@aws-sdk/client-s3');
  return {
    ...actual,
    S3Client: jest.fn(),
  };
});
jest.mock('@aws-sdk/s3-request-presigner');

// Mock config
jest.mock('../../src/config', () => ({
  config: {
    s3BucketName: 'test-bucket',
    awsRegion: 'us-east-1',
    awsAccessKeyId: 'test-access-key',
    awsSecretAccessKey: 'test-secret-key',
    nodeEnv: 'test',
  },
}));

// Mock logger
jest.mock('../../src/config/logger', () => ({
  createLogger: () => ({
    info: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

const mockSend = jest.fn();
(S3Client as jest.MockedClass<typeof S3Client>).mockImplementation(() => ({
  send: mockSend,
}) as any);

const mockGetSignedUrl = getSignedUrl as jest.MockedFunction<typeof getSignedUrl>;

// Import after mocks are set up
import { storageService } from '../../src/services/storage.service';

describe('StorageService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('uploadToS3', () => {
    it('uploads buffer and returns the public S3 URL', async () => {
      mockSend.mockResolvedValueOnce({});

      const buffer = Buffer.from('fake-image-data');
      const filename = 'images/user-1/job-1.png';

      const url = await storageService.uploadToS3(buffer, filename);

      expect(mockSend).toHaveBeenCalledTimes(1);
      const command = mockSend.mock.calls[0][0];
      expect(command).toBeInstanceOf(PutObjectCommand);
      expect(url).toBe('https://test-bucket.s3.us-east-1.amazonaws.com/images/user-1/job-1.png');
    });

    it('sets correct Content-Type for png', async () => {
      mockSend.mockResolvedValueOnce({});
      await storageService.uploadToS3(Buffer.from(''), 'file.png');

      const command = mockSend.mock.calls[0][0];
      expect(command.input.ContentType).toBe('image/png');
    });

    it('sets correct Content-Type for jpeg', async () => {
      mockSend.mockResolvedValueOnce({});
      await storageService.uploadToS3(Buffer.from(''), 'file.jpeg');

      const command = mockSend.mock.calls[0][0];
      expect(command.input.ContentType).toBe('image/jpeg');
    });

    it('sets correct Content-Type for webp', async () => {
      mockSend.mockResolvedValueOnce({});
      await storageService.uploadToS3(Buffer.from(''), 'file.webp');

      const command = mockSend.mock.calls[0][0];
      expect(command.input.ContentType).toBe('image/webp');
    });

    it('falls back to application/octet-stream for unknown extension', async () => {
      mockSend.mockResolvedValueOnce({});
      await storageService.uploadToS3(Buffer.from(''), 'file.bin');

      const command = mockSend.mock.calls[0][0];
      expect(command.input.ContentType).toBe('application/octet-stream');
    });

    it('throws when S3 send fails', async () => {
      mockSend.mockRejectedValueOnce(new Error('S3 network error'));

      await expect(
        storageService.uploadToS3(Buffer.from('data'), 'file.png'),
      ).rejects.toThrow('S3 network error');
    });

    it('sends the exact buffer content to S3', async () => {
      mockSend.mockResolvedValueOnce({});
      const buffer = Buffer.from('exact-bytes');
      await storageService.uploadToS3(buffer, 'file.png');

      const command = mockSend.mock.calls[0][0];
      expect(command.input.Body).toBe(buffer);
    });
  });

  describe('getSignedUrl', () => {
    it('returns a signed URL for the given key', async () => {
      mockGetSignedUrl.mockResolvedValueOnce('https://signed-url.example.com/file.png?X-Amz-Signature=abc');

      const url = await storageService.getSignedUrl('images/user-1/job-1.png');

      expect(mockGetSignedUrl).toHaveBeenCalledTimes(1);
      expect(url).toBe('https://signed-url.example.com/file.png?X-Amz-Signature=abc');
    });

    it('uses default expiry of 3600 seconds', async () => {
      mockGetSignedUrl.mockResolvedValueOnce('https://signed-url.example.com');

      await storageService.getSignedUrl('images/file.png');

      const [, , options] = mockGetSignedUrl.mock.calls[0];
      expect(options).toEqual({ expiresIn: 3600 });
    });

    it('uses custom expiry when provided', async () => {
      mockGetSignedUrl.mockResolvedValueOnce('https://signed-url.example.com');

      await storageService.getSignedUrl('images/file.png', 7200);

      const [, , options] = mockGetSignedUrl.mock.calls[0];
      expect(options).toEqual({ expiresIn: 7200 });
    });

    it('passes a GetObjectCommand to the presigner', async () => {
      mockGetSignedUrl.mockResolvedValueOnce('https://signed-url.example.com');

      await storageService.getSignedUrl('images/file.png');

      const [, command] = mockGetSignedUrl.mock.calls[0];
      expect(command).toBeInstanceOf(GetObjectCommand);
    });

    it('throws when presigner fails', async () => {
      mockGetSignedUrl.mockRejectedValueOnce(new Error('Presigner error'));

      await expect(storageService.getSignedUrl('file.png')).rejects.toThrow('Presigner error');
    });
  });

  describe('deleteObject', () => {
    it('sends a DeleteObjectCommand with the correct key', async () => {
      mockSend.mockResolvedValueOnce({});

      await storageService.deleteObject('images/user-1/job-1.png');

      expect(mockSend).toHaveBeenCalledTimes(1);
      const command = mockSend.mock.calls[0][0];
      expect(command).toBeInstanceOf(DeleteObjectCommand);
      expect(command.input.Key).toBe('images/user-1/job-1.png');
      expect(command.input.Bucket).toBe('test-bucket');
    });

    it('throws when S3 delete fails', async () => {
      mockSend.mockRejectedValueOnce(new Error('Delete failed'));

      await expect(storageService.deleteObject('file.png')).rejects.toThrow('Delete failed');
    });
  });
});
