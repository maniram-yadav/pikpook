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
const MAX_RECONNECT_ATTEMPTS = 2;
// TLS is only enabled when REDIS_URL uses the `rediss://` scheme (ioredis
// detects this from the URL itself) — forcing `tls: {}` unconditionally here
// broke plain `redis://` endpoints (e.g. a self-hosted Redis on a private
// VPC) because ioredis would send a TLS handshake to a server that only
// speaks plain TCP, causing an endless connect/retry loop.
const bullRedis = new Redis(config.redisUrl, {
  maxRetriesPerRequest: null, // Keep this null to satisfy BullMQ's internal validator
  
  retryStrategy(times: number): number | null {
    // Stop trying if we have hit our maximum limit
    if (times > MAX_RECONNECT_ATTEMPTS) {
      logger.error(`BullMQ redis reconnection failed permanently after ${MAX_RECONNECT_ATTEMPTS} attempts.`);
      return null; // Returning null tells ioredis to stop retrying
    }
    times += 1;
    const delay = Math.min(times * 1000, 5000);
    logger.warn(`BullMQ redis retry attempt ${times}/${MAX_RECONNECT_ATTEMPTS}, reconnecting in ${delay}ms`);
    return delay;
  },
});

bullRedis.on('connect', () => logger.info('BullMQ redis connected'));
bullRedis.on('ready', () => logger.info('BullMQ redis ready'));
bullRedis.on('error', (error: Error) => {
  logger.error('BullMQ redis connection error', { error: error.message });
});

// All Queues/Workers share the single `bullRedis` connection above, so its
// own 'connect'/'ready' events don't say which queue or worker is actually
// using it. Each queue/worker module calls this with its own identifier
// (e.g. 'audio-queue', 'audio-worker') to register tagged log lines for
// that identifier against the shared connection's lifecycle events.
const labeledConsumers = new Set<string>();

export function withConnectionLabel(label: string): typeof bullRedis {
  if (!labeledConsumers.has(label)) {
    labeledConsumers.add(label);
    logger.info(`[${label}] attached to shared BullMQ redis connection`);
    bullRedis.on('connect', () => logger.info(`[${label}] BullMQ redis connected`));
    bullRedis.on('ready', () => logger.info(`[${label}] BullMQ redis ready`));
    bullRedis.on('reconnecting', () => logger.warn(`[${label}] BullMQ redis reconnecting`));
    bullRedis.on('error', (error: Error) => {
      logger.error(`[${label}] BullMQ redis connection error`, { error: error.message });
    });
  }
  return bullRedis;
}

// BullMQ Workers hold their connection in a blocking read while waiting for
// jobs, so multiplexing several Workers onto the single shared `bullRedis`
// connection leaves it parked in a blocking call most of the time. Managed
// providers with a connection-proxy layer (e.g. Upstash) reset connections
// held in that state, which shows up as a repeating connect/ECONNRESET/retry
// loop. Each Worker gets its own dedicated connection (cloned from the same
// options via `.duplicate()`) so its blocking waits can't affect anyone else.
export function createWorkerConnection(label: string): typeof bullRedis {
  const connection = bullRedis.duplicate();
  logger.info(`[${label}] created dedicated BullMQ redis connection`);
  connection.on('connect', () => logger.info(`[${label}] BullMQ redis connected`));
  connection.on('ready', () => logger.info(`[${label}] BullMQ redis ready`));
  connection.on('reconnecting', () => logger.warn(`[${label}] BullMQ redis reconnecting`));
  connection.on('error', (error: Error) => {
    logger.error(`[${label}] BullMQ redis connection error`, { error: error.message });
  });
  return connection;
}

export { bullRedis };
export default bullRedis;
