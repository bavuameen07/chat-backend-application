import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

// Always load the backend project's root .env, even when node is launched
// with a different current working directory. Existing process env wins.
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
dotenv.config({ path: path.join(projectRoot, '.env') });

const emptyToUndefined = (val) => {
  if (val === undefined || val === null) return undefined;
  if (typeof val === 'string' && val.trim() === '') return undefined;
  return val;
};

const envSchema = z.object({
  NODE_ENV: z.preprocess(
    emptyToUndefined,
    z.enum(['development', 'test', 'production']).default('development')
  ),
  PORT: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(5000)
  ),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.preprocess(emptyToUndefined, z.string().default('7d')),
  CORS_ORIGIN: z.preprocess(emptyToUndefined, z.string().default('http://localhost:5173')),
  RATE_LIMIT_WINDOW_MS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(15 * 60 * 1000)
  ),
  RATE_LIMIT_MAX: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(200)
  ),
  AUTH_RATE_LIMIT_WINDOW_MS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(15 * 60 * 1000)
  ),
  AUTH_RATE_LIMIT_MAX: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(20)
  ),
  // Password reset email (SMTP). All optional so the app still boots without
  // email configured; forgot-password then fails closed (generic response,
  // error logged server-side) until SMTP is set up.
  SMTP_HOST: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
  SMTP_PORT: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(587)
  ),
  SMTP_SECURE: z.preprocess(
    (val) => {
      if (val === undefined || val === null || (typeof val === 'string' && val.trim() === '')) return false;
      if (typeof val === 'boolean') return val;
      return String(val).trim().toLowerCase() === 'true';
    },
    z.boolean().default(false)
  ),
  SMTP_USER: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
  SMTP_PASS: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  MAIL_FROM: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).default('CHIT CHAT <no-reply@chitchat.app>')
  ),
  // Public frontend origin used to build password-reset links.
  FRONTEND_URL: z.preprocess(
    emptyToUndefined,
    z.string().trim().url().default('http://localhost:3000')
  ),
  // Dev-only: when SMTP_HOST is unset and this is set (non-production), reset
  // emails are captured as JSON lines to this file instead of being delivered.
  MAIL_CAPTURE_FILE: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
  PASSWORD_RESET_RATE_LIMIT_WINDOW_MS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(15 * 60 * 1000)
  ),
  PASSWORD_RESET_RATE_LIMIT_MAX: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(5)
  ),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((i) => `${i.path.join('.') || 'env'}: ${i.message}`)
    .join('; ');
  console.error(`Invalid environment configuration: ${issues}`);
  // In tests we allow importing modules without exiting hard in some cases,
  // but missing critical env should fail fast for real runs.
  if (process.env.NODE_ENV !== 'test') {
    process.exit(1);
  }
  throw new Error(`Invalid environment configuration: ${issues}`);
}

const raw = parsed.data;

export const env = {
  ...raw,
  corsOrigins: raw.CORS_ORIGIN.split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  isProd: raw.NODE_ENV === 'production',
  isTest: raw.NODE_ENV === 'test',
  isDev: raw.NODE_ENV === 'development',
};
