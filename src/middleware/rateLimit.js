import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const makeLimiter = ({ windowMs, max, message }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message,
      code: 'RATE_LIMITED',
    },
  });

export const apiLimiter = makeLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  message: 'Too many requests, please try again later.',
});

export const authLimiter = makeLimiter({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  message: 'Too many authentication attempts, please try again later.',
});

// Stricter limiter for forgot/reset password (brute-force + mail-bomb guard).
export const passwordResetLimiter = makeLimiter({
  windowMs: env.PASSWORD_RESET_RATE_LIMIT_WINDOW_MS,
  max: env.PASSWORD_RESET_RATE_LIMIT_MAX,
  message: 'Too many password reset attempts, please try again later.',
});
