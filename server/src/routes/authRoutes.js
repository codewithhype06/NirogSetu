import { Router } from 'express';
import { createSession, getMe, logout, register } from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.post('/register', register);
router.post('/login', createSession);
router.get('/me', authenticate, getMe);
router.post('/logout', authenticate, logout);

export default router;
