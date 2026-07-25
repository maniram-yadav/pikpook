import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';

const LOG_DIR = path.resolve(process.cwd(), 'logs');

export function createLogger(service: string): winston.Logger {
  const isProduction = process.env.NODE_ENV === 'production' ||  process.env.NODE_ENV === 'development';

  const format = isProduction
    ? winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      )
    : winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.errors({ stack: true }),
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, service: svc, ...rest }) => {
          const extra = Object.keys(rest).length ? ` ${JSON.stringify(rest)}` : '';
          return `[${timestamp}] ${level} (${svc}): ${message}${extra}`;
        }),
      );

  const errorRotateTransport: DailyRotateFile = new DailyRotateFile({
    filename: path.join(LOG_DIR, 'error-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    level: 'error',
    maxFiles: '30d',
    zippedArchive: true,
  });

  const combinedRotateTransport: DailyRotateFile = new DailyRotateFile({
    filename: path.join(LOG_DIR, 'combined-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    maxFiles: '14d',
    zippedArchive: true,
  });

  const logger = winston.createLogger({
    level: isProduction ? 'info' : 'debug',
    format,
    defaultMeta: { service, env: process.env.NODE_ENV || 'development' },
    transports: [
      new winston.transports.Console(),
      errorRotateTransport,
      combinedRotateTransport,
    ],
    exitOnError: false,
  });

  return logger;
}

export default createLogger;
