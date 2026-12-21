import bcrypt from 'bcrypt';
import { AppError } from '../middleware/errorHandler.js';
import { Appointment } from '../models/Appointment.js';
import { AuditLog } from '../models/AuditLog.js';
import { Consultation } from '../models/Consultation.js';
import { Department } from '../models/Department.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { FollowUp } from '../models/FollowUp.js';
import { Hospital } from '../models/Hospital.js';
import { LabOrder } from '../models/LabOrder.js';
import { LabReport } from '../models/LabReport.js';
import { Notification } from '../models/Notification.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { PlatformSetting } from '../models/PlatformSetting.js';
import { Prescription } from '../models/Prescription.js';
import { User } from '../models/User.js';
import { recordAudit } from '../services/auditService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertObjectId,
  cleanString,
  parsePagination,
  todayIsoDate,
  validateObjectKeys,
} from '../utils/validation.js';

export const getPatientDashboard = asyncHandler(async (req, res) => {
  const patientId = req.authUser._id;
  const today = todayIsoDate();
  const [
    upcomingAppointments,
    completedVisits,
    activePrescriptions,
    availableReports,
    upcomingFollowUps,
    unreadNotifications,
    todayQueueToken,
  ] = await Promise.all([
    Appointment.countDocuments({ patient: patientId, status: { $in: ['pending', 'confirmed'] } }),
    Appointment.countDocuments({ patient: patientId, status: 'completed' }),
    Prescription.countDocuments({ patient: patientId, status: 'active' }),
    LabReport.countDocuments({ patient: patientId, status: 'available' }),
    FollowUp.countDocuments({ patient: patientId, status: 'upcoming' }),
    Notification.countDocuments({ recipient: patientId, read: false }),
    Appointment.findOne({ patient: patientId, date: today, status: { $in: ['pending', 'confirmed'] } })
      .populate('doctor', 'name')
      .select('tokenNumber queueStatus time date departmentName doctor'),
  ]);

  res.status(200).json({
    success: true,
    summary: {
      upcomingAppointments,
      completedVisits,
      activePrescriptions,
      availableReports,
      upcomingFollowUps,
      unreadNotifications,
      todayQueueToken,
    },
  });
});

export const getDoctorDashboard = asyncHandler(async (req, res) => {
  const doctorId = req.authUser._id;
  const today = todayIsoDate();
  const [
    todayAppointments,
    waitingCount,
    inConsultation,
    completedToday,
    totalConsultations,
    totalPrescriptions,
    pendingLabOrders,
  ] = await Promise.all([
    Appointment.countDocuments({ doctor: doctorId, date: today, status: { $ne: 'cancelled' } }),
    Appointment.countDocuments({ doctor: doctorId, date: today, queueStatus: 'waiting' }),
    Appointment.findOne({ doctor: doctorId, date: today, queueStatus: 'in_consultation' }).populate('patient', 'name'),
    Appointment.countDocuments({ doctor: doctorId, date: today, queueStatus: 'completed' }),
    Consultation.countDocuments({ doctor: doctorId }),
    Prescription.countDocuments({ doctor: doctorId }),
    LabOrder.countDocuments({ doctor: doctorId, status: { $nin: ['report_uploaded', 'cancelled'] } }),
  ]);

  res.status(200).json({
    success: true,
    summary: {
      todayAppointments,
      waitingCount,
      inConsultation,
      completedToday,
      totalConsultations,
      totalPrescriptions,
      pendingLabOrders,
    },
  });
});

export const getLabDashboard = asyncHandler(async (req, res) => {
  const hospitalId = req.authUser.hospital;
  const [requested, sampleCollected, inProcessing, reportsUploaded, verifiedReports] = await Promise.all([
    LabOrder.countDocuments({ hospital: hospitalId, status: 'requested' }),
    LabOrder.countDocuments({ hospital: hospitalId, status: 'sample_collected' }),
    LabOrder.countDocuments({ hospital: hospitalId, status: 'in_processing' }),
    LabReport.countDocuments({ hospital: hospitalId }),
    LabReport.countDocuments({ hospital: hospitalId, verificationStatus: 'verified' }),
  ]);

  res.status(200).json({
    success: true,
    summary: { requested, sampleCollected, inProcessing, reportsUploaded, verifiedReports },
  });
});

export const getAdminDashboard = asyncHandler(async (req, res) => {
  const hospitalId = req.authUser.hospital;
  const today = todayIsoDate();
  const [doctorsCount, departmentsCount, labStaffCount, appointmentsToday, totalAppointments, patientsCount, pendingLabOrders] =
    await Promise.all([
      DoctorProfile.countDocuments({ hospital: hospitalId, status: 'active' }),
      Department.countDocuments({ hospital: hospitalId, status: 'active' }),
      User.countDocuments({ hospital: hospitalId, role: 'lab', status: 'active' }),
      Appointment.countDocuments({ hospital: hospitalId, date: today, status: { $ne: 'cancelled' } }),
      Appointment.countDocuments({ hospital: hospitalId }),
      PatientProfile.countDocuments({ hospital: hospitalId }),
      LabOrder.countDocuments({ hospital: hospitalId, status: { $nin: ['report_uploaded', 'cancelled'] } }),
    ]);

  const statusBreakdown = await Appointment.aggregate([
    { $match: { hospital: req.authUser.hospital } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  res.status(200).json({
    success: true,
    summary: {
      doctorsCount,
      departmentsCount,
      labStaffCount,
      patientsCount,
      appointmentsToday,
      totalAppointments,
      pendingLabOrders,
      statusBreakdown,
    },
  });
});

export const getSuperAdminDashboard = asyncHandler(async (_req, res) => {
  const [hospitalsTotal, hospitalsActive, usersTotal, doctorsTotal, patientsTotal, appointmentsTotal, reportsTotal, auditLogsTotal] =
    await Promise.all([
      Hospital.countDocuments(),
      Hospital.countDocuments({ status: 'active' }),
      User.countDocuments(),
      User.countDocuments({ role: 'doctor' }),
      User.countDocuments({ role: 'patient' }),
      Appointment.countDocuments(),
      LabReport.countDocuments(),
      AuditLog.countDocuments(),
    ]);

  res.status(200).json({
    success: true,
    summary: {
      hospitalsTotal,
      hospitalsActive,
      usersTotal,
      doctorsTotal,
      patientsTotal,
      appointmentsTotal,
      reportsTotal,
      auditLogsTotal,
    },
  });
});

// --- Hospital Admins provisioning (Super Admin) ---
export const listHospitalAdmins = asyncHandler(async (_req, res) => {
  const items = await User.find({ role: 'hospital_admin' })
    .populate('hospital', 'name code status')
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, items });
});

export const createHospitalAdmin = asyncHandler(async (req, res) => {
  validateObjectKeys(req.body, ['name', 'email', 'password', 'hospitalId'], 'Hospital admin');
  const hospitalId = assertObjectId(req.body.hospitalId, 'hospitalId');
  const hospital = await Hospital.findById(hospitalId);
  if (!hospital) throw new AppError('Hospital not found', 404);

  const email = cleanString(req.body.email, { label: 'email', min: 5, max: 254, required: true }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError('Valid email required', 400);
  if (typeof req.body.password !== 'string' || req.body.password.length < 10 || Buffer.byteLength(req.body.password, 'utf8') > 72) {
    throw new AppError('Password must be 10–72 characters', 400);
  }
  const exists = await User.exists({ email });
  if (exists) throw new AppError('An account with this email already exists', 409);

  const admin = await User.create({
    name: cleanString(req.body.name, { label: 'name', min: 2, max: 120, required: true }),
    email,
    passwordHash: await bcrypt.hash(req.body.password, 12),
    role: 'hospital_admin',
    status: 'active',
    hospital: hospital._id,
    sessionVersion: 0,
  });

  await recordAudit({
    req,
    action: 'hospital_admin.create',
    resourceType: 'User',
    resourceId: admin._id,
    hospital: hospital._id,
  });

  await admin.populate('hospital', 'name code status');
  res.status(201).json({ success: true, admin });
});

// --- Platform Settings (Super Admin) ---
export const getPlatformSettings = asyncHandler(async (_req, res) => {
  let settings = await PlatformSetting.findOne({ key: 'global' });
  if (!settings) {
    settings = await PlatformSetting.create({ key: 'global' });
  }
  res.status(200).json({ success: true, settings });
});

export const updatePlatformSettings = asyncHandler(async (req, res) => {
  validateObjectKeys(
    req.body,
    ['platformName', 'supportEmail', 'defaultSlotMinutes', 'maintenanceMode', 'allowSelfRegistration'],
    'Platform settings'
  );
  const updates = { updatedBy: req.authUser._id };
  if (req.body.platformName !== undefined) {
    updates.platformName = cleanString(req.body.platformName, { label: 'platformName', min: 2, max: 120, required: true });
  }
  if (req.body.supportEmail !== undefined) {
    updates.supportEmail = cleanString(req.body.supportEmail, { label: 'supportEmail', max: 254 }).toLowerCase();
  }
  if (req.body.defaultSlotMinutes !== undefined) {
    const mins = Number(req.body.defaultSlotMinutes);
    if (!Number.isInteger(mins) || mins < 5 || mins > 120) throw new AppError('defaultSlotMinutes must be 5–120', 400);
    updates.defaultSlotMinutes = mins;
  }
  if (req.body.maintenanceMode !== undefined) updates.maintenanceMode = Boolean(req.body.maintenanceMode);
  if (req.body.allowSelfRegistration !== undefined) updates.allowSelfRegistration = Boolean(req.body.allowSelfRegistration);

  const settings = await PlatformSetting.findOneAndUpdate(
    { key: 'global' },
    { $set: updates },
    { returnDocument: 'after', upsert: true, runValidators: true }
  );

  await recordAudit({
    req,
    action: 'platform.settings.update',
    resourceType: 'PlatformSetting',
    resourceId: settings._id,
    metadata: { updatedFields: Object.keys(req.body) },
  });

  res.status(200).json({ success: true, settings });
});

export const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 30 });
  const filter = {};
  if (req.authUser.role === 'hospital_admin') {
    filter.hospital = req.authUser.hospital;
  } else if (req.query.hospitalId) {
    filter.hospital = assertObjectId(req.query.hospitalId, 'hospitalId');
  }
  if (req.query.action) {
    filter.action = String(req.query.action).slice(0, 120);
  }
  const [items, total] = await Promise.all([
    AuditLog.find(filter).populate('actor', 'name email role').sort({ createdAt: -1 }).skip(skip).limit(limit),
    AuditLog.countDocuments(filter),
  ]);
  res.status(200).json({
    success: true,
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});
