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
  const server = app.listen(config.port, () => {
    logger.info(`Server listening on port ${config.port}`, {
      env: config.nodeEnv,
      port: config.port,
      frontendUrl: config.frontendUrl,
    });
  });

  // Workers connect to Redis in the background so a slow/unreachable Redis
  // can't block Cloud Run's startup probe from seeing this port open.
  const workerStarters: Array<[string, () => Promise<void>]> = [
    ['Image processing', startWorker],
    ['Video processing', startVideoWorker],
    ['Audio processing', startAudioWorker],
    ['Scene merge', startMergeWorker],
    ['Story video', startStoryVideoWorker],
  ];

  for (const [name, start] of workerStarters) {
    start()
      .then(() => logger.info(`${name} worker started`))
      .catch((err) => logger.error(`${name} worker failed to start`, {
        error: err instanceof Error ? err.message : String(err),
      }));
  }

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
