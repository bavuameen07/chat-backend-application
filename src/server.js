import http from 'http';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB, getMongoStartupErrorMessage } from './config/db.js';
import { socketAuth } from './sockets/auth.js';
import { registerSocketHandlers } from './sockets/index.js';
import { startBlacklistCleanup, stopBlacklistCleanup } from './services/tokenBlacklist.service.js';

const app = createApp();
const server = http.createServer(app);

const allowedOrigins = new Set(env.corsOrigins);
const allowAll = env.corsOrigins.includes('*');
const corsOrigin = (origin, callback) => {
  // Allow non-browser clients (no Origin header) like Postman/curl/server-to-server.
  if (!origin) return callback(null, true);
  if (allowAll || allowedOrigins.has(origin)) return callback(null, true);
  return callback(new Error(`CORS blocked for origin: ${origin}`));
};

const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    credentials: true,
    methods: ['GET', 'POST'],
  },
  connectionStateRecovery: {
    maxDisconnectionDuration: 2 * 60 * 1000,
  },
});

io.use(socketAuth);
registerSocketHandlers(io);

app.set('io', io);

server.on('error', (err) => {
  console.error('HTTP server error:', {
    name: err?.name,
    code: err?.code,
    message: err?.message,
  });
});

let isShuttingDown = false;

const shutdown = async (signal = 'SIGTERM', exitCode = 0) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`${signal} received. Shutting down gracefully...`);

  // Stop accepting new connections
  const forceTimer = setTimeout(() => {
    console.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
  forceTimer.unref?.();

  try {
    await new Promise((resolve) => {
      server.close(() => resolve());
    });
    await io.close();
    await disconnectDB();
    stopBlacklistCleanup();
    console.log('Shutdown complete');
    process.exit(exitCode);
  } catch (err) {
    console.error('Error during shutdown:', err);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
  shutdown('unhandledRejection', 1);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  shutdown('uncaughtException', 1);
});

export const startServer = async () => {
  console.log(`Starting server (NODE_ENV=${env.NODE_ENV})...`);
  console.log('Connecting to database...');
  await connectDB();
  console.log('Database connection established.');

  startBlacklistCleanup();

  return new Promise((resolve, reject) => {
    const onError = (err) => {
      server.off('listening', onListening);
      reject(err);
    };
    const onListening = () => {
      server.off('error', onError);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : env.PORT;
      console.log(`Server listening on port ${port} (${env.NODE_ENV})`);
      resolve(server);
    };

    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(env.PORT);
  });
};

// Start only when executed directly
const isDirectRun = process.argv[1] && new URL(import.meta.url).pathname.toLowerCase() === new URL(`file:///${process.argv[1].replace(/\\/g, '/')}`).pathname.toLowerCase();
if (isDirectRun) {
  startServer().catch((err) => {
    console.error('Failed to start server:', {
      name: err?.name,
      code: err?.code,
      message: getMongoStartupErrorMessage(err),
    });
    if (err?.stack) console.error(err.stack);
    process.exit(1);
  });
}

export { app, server, io };
