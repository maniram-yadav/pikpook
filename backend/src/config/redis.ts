import Redis from 'ioredis';
import { config } from './index';
import { createLogger } from './logger';

const logger = createLogger('redis');

const redis = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 3,
  retryStrategy(times: number): number | null {
    if (times > 10) {
      logger.error('Redis max retry attempts reached. Giving up.');
      return null;
    }
    const delay = Math.min(times * 200, 5000);
    logger.warn(`Redis retry attempt ${times}, reconnecting in ${delay}ms`);
    return delay;
  },
  reconnectOnError(err: Error): boolean {
    const targetErrors = ['READONLY', 'ECONNRESET', 'ETIMEDOUT'];
    return targetErrors.some((e) => err.message.includes(e));
  },
  lazyConnect: false,
  enableReadyCheck: true,
});

redis.on('connect', () => {
  logger.info('Redis client connected');
});

redis.on('ready', () => {
  logger.info('Redis client ready');
});

redis.on('error', (error: Error) => {
  logger.error('Redis client error', { error: error.message });
});

redis.on('close', () => {
  logger.warn('Redis connection closed');
});

redis.on('reconnecting', () => {
  logger.info('Redis client reconnecting...');
});

redis.on('end', () => {
  logger.warn('Redis connection ended');
});

export { redis };
export default redis;
