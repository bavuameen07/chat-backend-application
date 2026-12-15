import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import * as conversationController from '../controllers/conversation.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', conversationController.listMyConversations);
router.post('/direct', ...conversationController.createDirectConversation);
router.post('/group', ...conversationController.createGroupConversation);
router.get('/:conversationId', ...conversationController.getConversation);
router.patch('/:conversationId', ...conversationController.updateGroup);
router.post('/:conversationId/members/:memberId', ...conversationController.addMember);
router.delete('/:conversationId/members/:memberId', ...conversationController.removeMember);
router.post('/:conversationId/leave', ...conversationController.leaveGroup);

export default router;
