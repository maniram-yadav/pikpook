import mongoose from 'mongoose';
import { config } from './index';
import { createLogger } from './logger';
import dns from 'node:dns/promises'; 
dns.setServers(["1.1.1.1", "8.8.8.8"]);

const logger = createLogger('database');

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 5000;

export async function connectDatabase(): Promise<typeof mongoose> {
  let retries = 0;

  while (retries < MAX_RETRIES) {
    try {
      logger.info('Connecting to MongoDB...', { uri: config.mongodbUri.replace(/\/\/.*@/, '//<credentials>@') });

      const connection = await mongoose.connect(config.mongodbUri, {
        autoIndex: !config.isProduction,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });

      logger.info('MongoDB connected successfully', {
        host: connection.connection.host,
        name: connection.connection.name,
      });

      mongoose.connection.on('error', (error) => {
        logger.error('MongoDB connection error', { error: error.message });
      });

      mongoose.connection.on('disconnected', () => {
        logger.warn('MongoDB disconnected. Attempting reconnection...');
      });

      mongoose.connection.on('reconnected', () => {
        logger.info('MongoDB reconnected successfully');
      });

      return connection;
    } catch (error) {
      retries++;
      const message = error instanceof Error ? error.message : String(error);
      logger.error(`MongoDB connection attempt ${retries}/${MAX_RETRIES} failed`, {
        error: message,
        nextRetryIn: retries < MAX_RETRIES ? `${RETRY_DELAY_MS}ms` : 'none',
      });

      if (retries >= MAX_RETRIES) {
        logger.error('Max MongoDB connection retries reached. Exiting.');
        throw new Error(`Failed to connect to MongoDB after ${MAX_RETRIES} attempts: ${message}`);
      }

      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }

  // Unreachable, but satisfies TypeScript
  throw new Error('Failed to connect to MongoDB');
}

export async function disconnectDatabase(): Promise<void> {
  try {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected gracefully');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error('Error disconnecting from MongoDB', { error: message });
    throw error;
  }
}

export default connectDatabase;
