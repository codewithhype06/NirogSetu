import { Router } from 'express';
import healthRoutes from './healthRoutes.js';

const router = Router();

router.use('/health', healthRoutes);

// Future Phase 2 API modules matching client/src/services/*:
// router.use('/auth', authRoutes);
// router.use('/patients', patientRoutes);
// router.use('/doctors', doctorRoutes);
// router.use('/appointments', appointmentRoutes);
// router.use('/queue', queueRoutes);
// router.use('/prescriptions', prescriptionRoutes);
// router.use('/lab', labRoutes);
// router.use('/reports', reportRoutes);
// router.use('/admin', adminRoutes);
// router.use('/super-admin', superAdminRoutes);
// router.use('/notifications', notificationRoutes);

export default router;
