import { Router } from 'express';
import {
  createDoctor,
  getDoctorById,
  getDoctorSlots,
  getMyDoctorProfile,
  listDoctors,
  updateDoctorAvailability,
  updateDoctorProfile,
  updateDoctorStatus,
} from '../controllers/doctorController.js';
import { authenticate, optionalAuthenticate } from '../middleware/authenticate.js';
import { requireRoles } from '../middleware/authorization.js';

const router = Router();

router.get('/', optionalAuthenticate, listDoctors);
router.get('/me', authenticate, requireRoles('doctor'), getMyDoctorProfile);
router.get('/:doctorId', optionalAuthenticate, getDoctorById);
router.get('/:doctorId/slots', optionalAuthenticate, getDoctorSlots);
router.get('/:doctorId/availability', optionalAuthenticate, getDoctorById);
router.post('/', authenticate, requireRoles('hospital_admin'), createDoctor);
router.patch('/:doctorId', authenticate, updateDoctorProfile);
router.put('/:doctorId/availability', authenticate, requireRoles('doctor', 'hospital_admin'), updateDoctorAvailability);
router.patch('/:doctorId/status', authenticate, requireRoles('hospital_admin'), updateDoctorStatus);

export default router;
