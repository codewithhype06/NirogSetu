import { Router } from 'express';
import {
  createDepartment,
  createHospital,
  getHospitalById,
  listDepartments,
  listHospitals,
  updateHospital,
  updateHospitalStatus,
} from '../controllers/hospitalController.js';
import { authenticate, optionalAuthenticate } from '../middleware/authenticate.js';
import { requireAuditedSuperAdmin, requireRoles } from '../middleware/authorization.js';

const router = Router();

router.get('/', optionalAuthenticate, listHospitals);
router.get('/:hospitalId', optionalAuthenticate, getHospitalById);
router.post(
  '/',
  authenticate,
  requireAuditedSuperAdmin({ action: 'hospital.route.create', resourceType: 'Hospital' }),
  createHospital
);
router.patch('/:hospitalId', authenticate, updateHospital);
router.patch(
  '/:hospitalId/status',
  authenticate,
  requireAuditedSuperAdmin({ action: 'hospital.route.status', resourceType: 'Hospital' }),
  updateHospitalStatus
);
router.get('/:hospitalId/departments', optionalAuthenticate, listDepartments);
router.post(
  '/:hospitalId/departments',
  authenticate,
  requireRoles('hospital_admin'),
  createDepartment
);

export default router;
