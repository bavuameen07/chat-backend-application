import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';

export const notFoundHandler = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, undefined, 'NOT_FOUND'));
};

export const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;
  let code = err.code;

  // Mongoose bad ObjectId
  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}`;
    code = 'INVALID_ID';
  }

  // Mongoose validation
  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }));
    code = 'VALIDATION_ERROR';
  }

  // Duplicate key
  if (err?.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    message = fields.length ? `${fields.join(', ')} already exists` : 'Duplicate value';
    code = 'DUPLICATE_KEY';
    details = { fields, keyValue: err.keyValue };
  }

  // JWT errors
  if (err?.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
    code = 'INVALID_TOKEN';
  }
  if (err?.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
    code = 'TOKEN_EXPIRED';
  }

  // Body parser JSON error
  if (err?.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON payload';
    code = 'INVALID_JSON';
  }

  const payload = {
    success: false,
    message,
    ...(code ? { code } : {}),
    ...(details ? { details } : {}),
  };

  if (!env.isProd && err?.stack) {
    payload.stack = err.stack;
  }

  // Avoid leaking internals for unknown 500s in production
  if (env.isProd && statusCode >= 500 && !err.isOperational) {
    payload.message = 'Internal server error';
    delete payload.details;
    delete payload.stack;
  }

  if (statusCode >= 500) {
    console.error('Error:', {
      message: err.message,
      stack: err.stack,
      path: req.originalUrl,
      method: req.method,
    });
  }

  res.status(statusCode).json(payload);
};
