import { Router } from 'express';
import {
  createFollowUp,
  listFollowUps,
  toggleFollowUpReminder,
  updateFollowUp,
} from '../controllers/followUpController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRoles } from '../middleware/authorization.js';

const router = Router();

router.use(authenticate);

router.get('/', listFollowUps);
router.post('/', requireRoles('doctor'), createFollowUp);
router.patch('/:id', requireRoles('doctor'), updateFollowUp);
router.patch('/:id/reminders/:reminderId', requireRoles('patient'), toggleFollowUpReminder);

export default router;
