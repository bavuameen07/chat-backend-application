import { z } from 'zod';
import { AppError } from '../utils/AppError.js';

const formatZodIssues = (issues) =>
  issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
    code: issue.code,
  }));

export const validate = (schemas = {}) => (req, _res, next) => {
  try {
    for (const key of ['body', 'query', 'params']) {
      const schema = schemas[key];
      if (!schema) continue;
      const parsed = schema.safeParse(req[key]);
      if (!parsed.success) {
        return next(
          new AppError('Validation failed', 400, { [key]: formatZodIssues(parsed.error.issues) }, 'VALIDATION_ERROR')
        );
      }
      req[key] = parsed.data;
    }
    return next();
  } catch (err) {
    return next(err);
  }
};

// Common schemas
export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid id format');

export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().datetime().optional(), // ISO date cursor
  page: z.coerce.number().int().min(1).optional(), // fallback
});

export const zod = z;
