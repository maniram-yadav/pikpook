import { Pool, PoolConfig } from 'pg';
import { config } from './index';
import { createLogger } from './logger';

const logger = createLogger('postgres');

function buildPoolConfig(): PoolConfig {
  const pg = config.postgres;

  if (pg.url) {
    return {
      connectionString: pg.url,
      ssl: pg.ssl ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    };
  }

  // Google Cloud SQL Auth Proxy via Unix socket
  if (pg.cloudSqlConnectionName) {
    return {
      host: pg.cloudSqlConnectionName,
      user: pg.user,
      password: pg.password,
      database: pg.database,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    };
  }

  return {
    host: pg.host,
    port: pg.port,
    user: pg.user,
    password: pg.password,
    database: pg.database,
    ssl: pg.ssl ? { rejectUnauthorized: false } : false,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  };
}

export const pgPool = new Pool(buildPoolConfig());

pgPool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error', { error: err.message });
});

export async function connectPostgres(): Promise<void> {
  const client = await pgPool.connect();
  try {
    await client.query('SELECT 1');
    logger.info('PostgreSQL connection verified');
  } finally {
    client.release();
  }
}

export async function disconnectPostgres(): Promise<void> {
  await pgPool.end();
  logger.info('PostgreSQL pool closed');
}
