import { Router } from 'express';
import {
  createLabCatalogItem,
  createLabOrders,
  createLabStaff,
  listLabCatalog,
  listLabOrders,
  listLabStaff,
  updateLabOrderStatus,
  updateLabStaffStatus,
} from '../controllers/labController.js';
import { authenticate, optionalAuthenticate } from '../middleware/authenticate.js';
import { requireRoles } from '../middleware/authorization.js';

const router = Router();

router.get('/catalog', optionalAuthenticate, listLabCatalog);
router.post('/catalog', authenticate, requireRoles('hospital_admin'), createLabCatalogItem);

router.get('/requests', authenticate, listLabOrders);
router.post('/requests', authenticate, requireRoles('doctor'), createLabOrders);
router.patch('/requests/:id', authenticate, requireRoles('lab', 'hospital_admin'), updateLabOrderStatus);

router.get('/staff', authenticate, requireRoles('hospital_admin'), listLabStaff);
router.post('/staff', authenticate, requireRoles('hospital_admin'), createLabStaff);
router.patch('/staff/:id/status', authenticate, requireRoles('hospital_admin'), updateLabStaffStatus);

export default router;
