import { Router } from 'express';
import {
  createPrescription,
  getPrescriptionById,
  listPrescriptions,
  updatePrescriptionStatus,
} from '../controllers/prescriptionController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRoles } from '../middleware/authorization.js';

const router = Router();

router.use(authenticate);

router.get('/', listPrescriptions);
router.get('/:id', getPrescriptionById);
router.post('/', requireRoles('doctor'), createPrescription);
router.patch('/:id/status', requireRoles('doctor'), updatePrescriptionStatus);

export default router;
