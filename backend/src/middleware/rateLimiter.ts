import rateLimit from 'express-rate-limit';
import { config } from '../config';

export const generalLimiter = rateLimit({
  windowMs: config.rateLimit.general.windowMs,
  max:      config.rateLimit.general.max,
  standardHeaders: true,
  legacyHeaders: false,
  // Don't rate-limit polling reads — they dominate traffic on the dashboard
  skip: (req) => req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests, please try again later',
    },
  },
});

export const authLimiter = rateLimit({
  windowMs: config.rateLimit.auth.windowMs,
  max:      config.rateLimit.auth.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts, please try again later',
    },
  },
});

export const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many messages sent, please try again later',
    },
  },
});

export const generationLimiter = rateLimit({
  windowMs: config.rateLimit.generation.windowMs,
  max:      config.rateLimit.generation.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many generation requests, please try again later',
    },
  },
});
