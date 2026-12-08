import express from 'express';
import { getHubs, updateHub } from '../controllers/hubController.js';
import { authGuard, authorize } from '../middleware/authMiddleware.js';
import validateObjectId from '../middleware/validateObjectId.js';

const router = express.Router();

router.get('/', getHubs);
router.patch('/:id', authGuard, authorize('agent'), validateObjectId('id'), updateHub);

export default router;
