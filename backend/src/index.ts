import { config } from './config';
import { connectDatabase, disconnectDatabase } from './config/database';
import { connectPostgres, disconnectPostgres } from './config/postgres';
import { runMigrations } from './config/runMigrations';
import { createLogger } from './config/logger';
import app from './app';
import { startWorker, stopWorker } from './queue/imageWorker';
import { startVideoWorker, stopVideoWorker } from './queue/videoWorker';
import { startAudioWorker, stopAudioWorker } from './queue/audioWorker';
import { startMergeWorker, stopMergeWorker } from './queue/mergeWorker';
import { startStoryVideoWorker, stopStoryVideoWorker } from './queue/storyVideoWorker';

const logger = createLogger('server');

async function main(): Promise<void> {
  await connectDatabase();
  logger.info('MongoDB Database connected');

  if(config.dbProvider==='postgres'){    
    await connectPostgres();
    logger.info('PostgreSQL connected');
    
    await runMigrations();
    logger.info('PostgreSQL migrations applied');

  }
  await startWorker();
  logger.info('Image processing worker started');

  await startVideoWorker();
  logger.info('Video processing worker started');

  await startAudioWorker();
  logger.info('Audio processing worker started');

  await startMergeWorker();
  logger.info('Scene merge worker started');

  await startStoryVideoWorker();
  logger.info('Story video worker started');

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

    try { await stopWorker();      logger.info('Image worker stopped');  } catch (err) { logger.error('Error stopping image worker',  { error: err }); }
    try { await stopVideoWorker(); logger.info('Video worker stopped');  } catch (err) { logger.error('Error stopping video worker',  { error: err }); }
    try { await stopAudioWorker(); logger.info('Audio worker stopped');  } catch (err) { logger.error('Error stopping audio worker',  { error: err }); }
    try { await stopMergeWorker();       logger.info('Merge worker stopped');        } catch (err) { logger.error('Error stopping merge worker',        { error: err }); }
    try { await stopStoryVideoWorker(); logger.info('Story video worker stopped'); } catch (err) { logger.error('Error stopping story video worker', { error: err }); }

    try {
      await disconnectDatabase();
      logger.info('Database disconnected');
    } catch (err) {
      logger.error('Error disconnecting database', { error: err });
    }

    try {
      await disconnectPostgres();
      logger.info('PostgreSQL disconnected');
    } catch (err) {
      logger.error('Error disconnecting PostgreSQL', { error: err });
    }

    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));
}

main().catch((err) => {
  logger.error('Failed to start server', { error: err });
  process.exit(1);
});
