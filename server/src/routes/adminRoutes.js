import { Router } from 'express';
import {
  createHospitalAdmin,
  getAdminDashboard,
  getDoctorDashboard,
  getLabDashboard,
  getPatientDashboard,
  getPlatformSettings,
  getSuperAdminDashboard,
  listAuditLogs,
  listHospitalAdmins,
  updatePlatformSettings,
} from '../controllers/dashboardController.js';
import {
  createDepartment,
  createHospital,
  listDepartments,
  listHospitals,
  updateDepartment,
  updateDepartmentStatus,
  updateHospital,
  updateHospitalStatus,
} from '../controllers/hospitalController.js';
import { createLabStaff, listLabStaff, updateLabStaffStatus } from '../controllers/labController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAuditedSuperAdmin, requireRoles } from '../middleware/authorization.js';

export const dashboardRouter = Router();
dashboardRouter.use(authenticate);
dashboardRouter.get('/patient', requireRoles('patient'), getPatientDashboard);
dashboardRouter.get('/doctor', requireRoles('doctor'), getDoctorDashboard);
dashboardRouter.get('/lab', requireRoles('lab'), getLabDashboard);
dashboardRouter.get('/admin', requireRoles('hospital_admin'), getAdminDashboard);
dashboardRouter.get(
  '/super-admin',
  requireAuditedSuperAdmin({ action: 'dashboard.super_admin.view', resourceType: 'Dashboard' }),
  getSuperAdminDashboard
);

export const adminRouter = Router();
adminRouter.use(authenticate, requireRoles('hospital_admin'));
adminRouter.get('/dashboard', getAdminDashboard);
adminRouter.get('/departments', listDepartments);
adminRouter.post('/departments', createDepartment);
adminRouter.patch('/departments/:id', updateDepartment);
adminRouter.patch('/departments/:id/status', updateDepartmentStatus);
adminRouter.get('/staff', listLabStaff);
adminRouter.post('/staff', createLabStaff);
adminRouter.patch('/staff/:id/status', updateLabStaffStatus);
adminRouter.get('/audit-logs', listAuditLogs);

export const superAdminRouter = Router();
superAdminRouter.use(authenticate);
superAdminRouter.get(
  '/dashboard',
  requireAuditedSuperAdmin({ action: 'super_admin.dashboard.view', resourceType: 'Dashboard' }),
  getSuperAdminDashboard
);
superAdminRouter.get(
  '/analytics',
  requireAuditedSuperAdmin({ action: 'super_admin.analytics.view', resourceType: 'Analytics' }),
  getSuperAdminDashboard
);
superAdminRouter.get(
  '/hospitals',
  requireAuditedSuperAdmin({ action: 'super_admin.hospitals.list', resourceType: 'Hospital' }),
  listHospitals
);
superAdminRouter.post(
  '/hospitals',
  requireAuditedSuperAdmin({ action: 'super_admin.hospitals.create', resourceType: 'Hospital' }),
  createHospital
);
superAdminRouter.patch(
  '/hospitals/:hospitalId',
  requireAuditedSuperAdmin({ action: 'super_admin.hospitals.update', resourceType: 'Hospital' }),
  updateHospital
);
superAdminRouter.patch(
  '/hospitals/:hospitalId/status',
  requireAuditedSuperAdmin({ action: 'super_admin.hospitals.status', resourceType: 'Hospital' }),
  updateHospitalStatus
);
superAdminRouter.get(
  '/admins',
  requireAuditedSuperAdmin({ action: 'super_admin.admins.list', resourceType: 'User' }),
  listHospitalAdmins
);
superAdminRouter.post(
  '/admins',
  requireAuditedSuperAdmin({ action: 'super_admin.admins.create', resourceType: 'User' }),
  createHospitalAdmin
);
superAdminRouter.get(
  '/settings',
  requireAuditedSuperAdmin({ action: 'super_admin.settings.view', resourceType: 'PlatformSetting' }),
  getPlatformSettings
);
superAdminRouter.patch(
  '/settings',
  requireAuditedSuperAdmin({ action: 'super_admin.settings.update', resourceType: 'PlatformSetting' }),
  updatePlatformSettings
);
superAdminRouter.get(
  '/audit-logs',
  requireAuditedSuperAdmin({ action: 'super_admin.audit_logs.view', resourceType: 'AuditLog' }),
  listAuditLogs
);
