import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandlers.js';

export const createApp = () => {
  const app = express();

  app.disable('x-powered-by');

  if (env.isProd) {
    app.set('trust proxy', 1);
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = new Set(env.corsOrigins);
  const allowAll = env.corsOrigins.includes('*');

  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser clients (no Origin header) like Postman/curl/server-to-server.
        if (!origin) return callback(null, true);
        if (allowAll || allowedOrigins.has(origin)) return callback(null, true);
        return callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.use('/api', apiLimiter);
  app.use('/api', routes);

  // Root convenience
  app.get('/', (_req, res) => {
    res.json({
      success: true,
      message: 'Chat API is running',
      data: { health: '/api/health' },
    });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
