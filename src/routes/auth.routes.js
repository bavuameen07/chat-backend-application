import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { authLimiter, passwordResetLimiter } from '../middleware/rateLimit.js';
import * as authController from '../controllers/auth.controller.js';

const router = Router();

router.post('/register', authLimiter, ...authController.register);
router.post('/login', authLimiter, ...authController.login);
router.post('/forgot-password', passwordResetLimiter, ...authController.forgotPassword);
router.post('/reset-password', passwordResetLimiter, ...authController.resetPassword);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.me);
router.patch('/me', authenticate, ...authController.updateMe);
router.post('/change-password', authenticate, authLimiter, ...authController.changePassword);
router.get('/users', authenticate, ...authController.searchUsers);

export default router;
