import { Router } from 'express';
import {
  callNextPatient,
  getDoctorQueue,
  getMyPatientQueue,
  updateQueueStatus,
} from '../controllers/queueController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRoles } from '../middleware/authorization.js';

const router = Router();

router.use(authenticate);

router.get('/my', requireRoles('patient'), getMyPatientQueue);
router.get('/doctor/:doctorId', getDoctorQueue);
router.post('/doctor/:doctorId/call-next', requireRoles('doctor', 'hospital_admin'), callNextPatient);
router.patch('/:appointmentId/status', requireRoles('doctor', 'hospital_admin'), updateQueueStatus);

export default router;
