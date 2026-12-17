import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import * as messageController from '../controllers/message.controller.js';

const router = Router();

router.use(authenticate);

router.get('/conversations/:conversationId/messages', ...messageController.listMessages);
router.post('/conversations/:conversationId/messages', ...messageController.sendMessage);
router.post('/conversations/:conversationId/read', ...messageController.markRead);
router.delete('/messages/:messageId', ...messageController.deleteMessage);
router.put('/messages/:messageId/reactions', ...messageController.setReaction);

export default router;
