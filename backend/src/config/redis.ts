import Redis from 'ioredis';
import { config } from './index';
import { createLogger } from './logger';

const logger = createLogger('redis');

// const redis = new Redis(config.redisUrl, {
//   maxRetriesPerRequest: null,
//   retryStrategy(times: number): number | null {
//     if (times > 10) {
//       logger.error('Redis max retry attempts reached. Giving up.');
//       return null;
//     }
//     const delay = Math.min(times * 200, 5000);
//     logger.warn(`Redis retry attempt ${times}, reconnecting in ${delay}ms`);
//     return delay;
//   },
//   reconnectOnError(err: Error): boolean {
//     const targetErrors = ['READONLY', 'ECONNRESET', 'ETIMEDOUT'];
//     return targetErrors.some((e) => err.message.includes(e));
//   },
//   lazyConnect: false,
//   enableReadyCheck: true,
// });

// redis.on('connect', () => {
//   logger.info('Redis client connected');
// });

// redis.on('ready', () => {
//   logger.info('Redis client ready');
// });

// redis.on('error', (error: Error) => {
//   logger.error('Redis client error', { error: error.message });
// });

// redis.on('close', () => {
//   logger.warn('Redis connection closed');
// });

// redis.on('reconnecting', () => {
//   logger.info('Redis client reconnecting...');
// });

// redis.on('end', () => {
//   logger.warn('Redis connection ended');
// });

// Shared connection for all BullMQ Queue/Worker instances. BullMQ requires
// maxRetriesPerRequest: null on any connection passed to a Worker, and one
// connection can safely be reused across many Queues/Workers — avoids
// opening a separate Redis connection per queue (matters on providers like
// Upstash that cap concurrent connections).
// Set your desired maximum retry attempts (e.g., 20 attempts)
const MAX_RECONNECT_ATTEMPTS = 20;
logger.info(config.redisUrl);
const bullRedis = new Redis(config.redisUrl, {
  tls: {}, 
  maxRetriesPerRequest: null, // Keep this null to satisfy BullMQ's internal validator
  
  retryStrategy(times: number): number | null {
    // Stop trying if we have hit our maximum limit
    if (times > MAX_RECONNECT_ATTEMPTS) {
      logger.error(`BullMQ redis reconnection failed permanently after ${MAX_RECONNECT_ATTEMPTS} attempts.`);
      return null; // Returning null tells ioredis to stop retrying
    }

    const delay = Math.min(times * 200, 5000);
    logger.warn(`BullMQ redis retry attempt ${times}/${MAX_RECONNECT_ATTEMPTS}, reconnecting in ${delay}ms`);
    return delay;
  },
});

bullRedis.on('connect', () => logger.info('BullMQ redis connected'));
bullRedis.on('ready', () => logger.info('BullMQ redis ready'));
bullRedis.on('error', (error: Error) => {
  logger.error('BullMQ redis connection error', { error: error.message });
});

export { bullRedis };
export default bullRedis;
