import { config } from './config';
import { connectDatabase, disconnectDatabase } from './config/database';
import { createLogger } from './config/logger';
import app from './app';
import { startWorker, stopWorker } from './queue/imageWorker';

const logger = createLogger('server');

async function main(): Promise<void> {
  await connectDatabase();
  logger.info('Database connected');

  await startWorker();
  logger.info('Image processing worker started');

  const server = app.listen(config.port, () => {
    logger.info(`Server listening on port ${config.port}`, {
      env: config.nodeEnv,
      port: config.port,
      frontendUrl: config.frontendUrl,
    });
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info(`Received ${signal}. Starting graceful shutdown...`);

    server.close(() => {
      logger.info('HTTP server closed');
    });

    try {
      await stopWorker();
      logger.info('Worker stopped');
    } catch (err) {
      logger.error('Error stopping worker', { error: err });
    }

    try {
      await disconnectDatabase();
      logger.info('Database disconnected');
    } catch (err) {
      logger.error('Error disconnecting database', { error: err });
    }

    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  logger.error('Failed to start server', { error: err });
  process.exit(1);
});
