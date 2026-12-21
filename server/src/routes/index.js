import { Router } from 'express';
import { adminRouter, dashboardRouter, superAdminRouter } from './adminRoutes.js';
import appointmentRoutes from './appointmentRoutes.js';
import authRoutes from './authRoutes.js';
import consultationRoutes from './consultationRoutes.js';
import departmentRoutes from './departmentRoutes.js';
import doctorRoutes from './doctorRoutes.js';
import followUpRoutes from './followUpRoutes.js';
import healthRoutes from './healthRoutes.js';
import hospitalRoutes from './hospitalRoutes.js';
import labRoutes from './labRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import patientRoutes from './patientRoutes.js';
import prescriptionRoutes from './prescriptionRoutes.js';
import queueRoutes from './queueRoutes.js';
import reportRoutes from './reportRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/hospitals', hospitalRoutes);
router.use('/departments', departmentRoutes);
router.use('/doctors', doctorRoutes);
router.use('/patients', patientRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/queue', queueRoutes);
router.use('/consultations', consultationRoutes);
router.use('/prescriptions', prescriptionRoutes);
router.use('/follow-ups', followUpRoutes);
router.use('/lab', labRoutes);
router.use('/reports', reportRoutes);
router.use('/notifications', notificationRoutes);
router.use('/dashboard', dashboardRouter);
router.use('/admin', adminRouter);
router.use('/super-admin', superAdminRouter);

export default router;
