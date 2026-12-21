import { Router } from 'express';
import {
  cancelAppointment,
  createAppointment,
  getAppointmentById,
  listAppointments,
  rescheduleAppointment,
  updateAppointmentStatus,
} from '../controllers/appointmentController.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.use(authenticate);

router.get('/', listAppointments);
router.get('/:id', getAppointmentById);
router.post('/', createAppointment);
router.patch('/:id/status', updateAppointmentStatus);
router.patch('/:id/cancel', cancelAppointment);
router.patch('/:id/reschedule', rescheduleAppointment);

export default router;
