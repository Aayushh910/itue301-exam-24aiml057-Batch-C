import express from 'express';
import {
  createAgent,
  getAdminParcelById,
  getAdminParcels,
  getAgents,
  getCustomerById,
  getCustomers,
  getStats,
} from '../controllers/adminController.js';
import { createHub, updateHub } from '../controllers/hubController.js';
import { authGuard, authorize } from '../middleware/authMiddleware.js';
import validateObjectId from '../middleware/validateObjectId.js';

const router = express.Router();

router.use(authGuard, authorize('admin'));

router.get('/stats', getStats);

router.get('/customers', getCustomers);
router.get('/customers/:id', validateObjectId('id'), getCustomerById);

router.get('/agents', getAgents);
router.post('/agents', createAgent);

router.post('/hubs', createHub);
router.patch('/hubs/:id', validateObjectId('id'), updateHub);

router.get('/parcels', getAdminParcels);
router.get('/parcels/:id', validateObjectId('id'), getAdminParcelById);

export default router;
