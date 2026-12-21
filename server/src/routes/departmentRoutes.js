import { Router } from 'express';
import {
  createDepartment,
  listDepartments,
  updateDepartment,
  updateDepartmentStatus,
} from '../controllers/hospitalController.js';
import { authenticate, optionalAuthenticate } from '../middleware/authenticate.js';
import { requireRoles } from '../middleware/authorization.js';

const router = Router();

router.get('/', optionalAuthenticate, listDepartments);
router.post('/', authenticate, requireRoles('hospital_admin'), createDepartment);
router.patch('/:id', authenticate, requireRoles('hospital_admin'), updateDepartment);
router.patch('/:id/status', authenticate, requireRoles('hospital_admin'), updateDepartmentStatus);

export default router;
