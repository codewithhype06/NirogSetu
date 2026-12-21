import { Router } from 'express';
import {
  downloadReport,
  getReportById,
  listReports,
  uploadReport,
  verifyReport,
} from '../controllers/reportController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRoles } from '../middleware/authorization.js';
import { privateFileUpload } from '../utils/upload.js';

const router = Router();

router.use(authenticate);

router.get('/', listReports);
router.get('/:id', getReportById);
router.post('/', requireRoles('lab', 'hospital_admin'), privateFileUpload.single('file'), uploadReport);
router.patch('/:id/verify', requireRoles('lab', 'hospital_admin'), verifyReport);
router.get('/:id/download', downloadReport);

export default router;
