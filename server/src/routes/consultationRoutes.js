import { Router } from 'express';
import {
  createConsultation,
  getConsultationById,
  listConsultations,
  updateConsultation,
} from '../controllers/consultationController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRoles } from '../middleware/authorization.js';

const router = Router();

router.use(authenticate);

router.get('/', listConsultations);
router.get('/:id', getConsultationById);
router.post('/', requireRoles('doctor'), createConsultation);
router.patch('/:id', requireRoles('doctor'), updateConsultation);

export default router;
