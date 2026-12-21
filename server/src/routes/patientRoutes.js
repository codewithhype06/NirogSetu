import { Router } from 'express';
import {
  addFamilyMember,
  deleteFamilyMember,
  downloadHealthDocument,
  getMyPatientProfile,
  getPatientById,
  getPatientMedicalHistory,
  listFamilyMembers,
  listHealthDocuments,
  listPatients,
  updateMyPatientProfile,
  updatePatientById,
  updatePatientStatus,
  uploadHealthDocument,
} from '../controllers/patientController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRoles } from '../middleware/authorization.js';
import { privateFileUpload } from '../utils/upload.js';

const router = Router();

router.use(authenticate);

router.get('/', listPatients);
router.get('/me', requireRoles('patient'), getMyPatientProfile);
router.patch('/me', requireRoles('patient'), updateMyPatientProfile);
router.get('/me/family', requireRoles('patient'), listFamilyMembers);
router.post('/me/family', requireRoles('patient'), addFamilyMember);
router.post('/family', requireRoles('patient'), addFamilyMember);
router.delete('/me/family/:memberId', requireRoles('patient'), deleteFamilyMember);
router.get('/me/documents', requireRoles('patient'), listHealthDocuments);
router.post('/me/documents', requireRoles('patient'), privateFileUpload.single('file'), uploadHealthDocument);
router.get('/documents/:docId/download', requireRoles('patient'), downloadHealthDocument);
router.get('/:patientId', getPatientById);
router.patch('/:patientId', updatePatientById);
router.patch('/:patientId/status', requireRoles('hospital_admin'), updatePatientStatus);
router.get('/:patientId/history', getPatientMedicalHistory);

export default router;
