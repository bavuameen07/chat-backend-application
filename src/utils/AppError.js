export class AppError extends Error {
  constructor(message, statusCode = 500, details = undefined, code = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.status = statusCode >= 400 && statusCode < 500 ? 'fail' : 'error';
    this.isOperational = true;
    this.details = details;
    this.code = code;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export const createError = (statusCode, message, details, code) =>
  new AppError(message, statusCode, details, code);
