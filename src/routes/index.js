import { Router } from 'express';
import mongoose from 'mongoose';
import { sendSuccess } from '../utils/response.js';
import authRoutes from './auth.routes.js';
import conversationRoutes from './conversation.routes.js';
import messageRoutes from './message.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  const dbStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  return sendSuccess(res, {
    message: 'Server is healthy',
    data: {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      db: {
        state: dbStateMap[mongoose.connection.readyState] || 'unknown',
      },
    },
  });
});

router.use('/auth', authRoutes);
router.use('/conversations', conversationRoutes);
router.use('/', messageRoutes);

export default router;
