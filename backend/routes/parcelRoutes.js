import express from 'express';
import {
  cancelParcel,
  createParcel,
  getMyParcels,
  lookupParcelForAgent,
  updateParcelStatus,
} from '../controllers/parcelController.js';
import { authGuard, authorize } from '../middleware/authMiddleware.js';
import validateObjectId from '../middleware/validateObjectId.js';
import validateParcel from '../middleware/validateParcel.js';

const router = express.Router();

router.post('/', authGuard, authorize('customer'), validateParcel, createParcel);
router.get('/my', authGuard, authorize('customer'), getMyParcels);
router.get('/lookup/:identifier', authGuard, authorize('agent'), lookupParcelForAgent);
router.patch('/:id/cancel', authGuard, authorize('customer'), validateObjectId('id'), cancelParcel);
router.patch('/:id/status', authGuard, authorize('agent'), validateObjectId('id'), updateParcelStatus);

export default router;
