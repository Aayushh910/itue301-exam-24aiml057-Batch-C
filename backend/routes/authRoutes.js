import express from 'express';
import { getMe, login, register } from '../controllers/authController.js';
import { authGuard } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authGuard, getMe);

export default router;
