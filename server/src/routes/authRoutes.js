import { Router } from 'express';
import { createSession, getMe, logout, register } from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authRateLimiter } from '../middleware/security.js';

const router = Router();

router.post('/register', authRateLimiter, register);
router.post('/login', authRateLimiter, createSession);
router.get('/me', authenticate, getMe);
router.post('/logout', authenticate, logout);

export default router;
