import crypto from 'node:crypto';
import { AppError } from '../middleware/errorHandler.js';
import { LabOrder } from '../models/LabOrder.js';
import { LabReport } from '../models/LabReport.js';
import { User } from '../models/User.js';
import { recordAudit } from '../services/auditService.js';
import { createNotification } from '../services/notificationService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { savePrivateUploadedFile, streamPrivateFile } from '../utils/upload.js';
import {
  assertObjectId,
  buildPaginatedResponse,
  cleanString,
  isValidIsoDate,
  parsePagination,
  todayIsoDate,
} from '../utils/validation.js';

function makeCode(prefix) {
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function canAccessReport(user, report) {
  if (user.role === 'patient') {
    return report.patient._id
      ? report.patient._id.toString() === user._id.toString()
      : report.patient.toString() === user._id.toString();
  }
  if (user.role === 'doctor') {
    const isOrderDoctor = report.doctor
      ? (report.doctor._id ? report.doctor._id.toString() : report.doctor.toString()) === user._id.toString()
      : false;
    const sameHospital = user.hospital && report.hospital.toString() === user.hospital.toString();
    return isOrderDoctor || sameHospital;
  }
  if (user.role === 'lab' || user.role === 'hospital_admin') {
    return Boolean(user.hospital) && report.hospital.toString() === user.hospital.toString();
  }
  if (user.role === 'super_admin') {
    return true;
  }
  return false;
}

export const listReports = asyncHandler(async (req, res) => {
  const user = req.authUser;
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};

  if (user.role === 'patient') {
    filter.patient = user._id;
  } else if (user.role === 'doctor') {
    filter.$or = [{ doctor: user._id }, { hospital: user.hospital }];
  } else if (user.role === 'lab' || user.role === 'hospital_admin') {
    filter.hospital = user.hospital;
  } else if (user.role === 'super_admin') {
    if (req.query.hospitalId) filter.hospital = assertObjectId(req.query.hospitalId, 'hospitalId');
  } else {
    throw new AppError('Unauthorized to access reports', 403);
  }

  if (req.query.patientId && user.role !== 'patient') {
    filter.patient = assertObjectId(req.query.patientId, 'patientId');
  }

  const [items, total] = await Promise.all([
    LabReport.find(filter)
      .populate('patient', 'name email')
      .populate('doctor', 'name email')
      .populate('uploadedBy', 'name role')
      .populate('labOrder', 'orderCode status')
      .sort({ testDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    LabReport.countDocuments(filter),
  ]);

  res.status(200).json({ success: true, ...buildPaginatedResponse(items, total, { page, limit }) });
});

export const getReportById = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'reportId');
  const report = await LabReport.findById(id)
    .populate('patient', 'name email')
    .populate('doctor', 'name email')
    .populate('uploadedBy', 'name role')
    .populate('labOrder', 'orderCode status');
  if (!report) throw new AppError('Lab report not found', 404);
  if (!canAccessReport(req.authUser, report)) {
    throw new AppError('You are not authorized to view this lab report', 403);
  }
  if (req.authUser.role === 'super_admin') {
    await recordAudit({
      req,
      action: 'report.view',
      resourceType: 'LabReport',
      resourceId: report._id,
      hospital: report.hospital,
    });
  }
  res.status(200).json({ success: true, report });
});

export const uploadReport = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const labOrderId = body.labOrderId || body.requestId ? assertObjectId(body.labOrderId || body.requestId, 'labOrderId') : null;
  let order = null;
  if (labOrderId) {
    order = await LabOrder.findById(labOrderId);
    if (!order) throw new AppError('Lab order not found', 404);
    if (
      req.authUser.role !== 'super_admin' &&
      order.hospital.toString() !== req.authUser.hospital?.toString()
    ) {
      throw new AppError('Cannot upload report for another hospital', 403);
    }
  }

  const patientId = order ? order.patient.toString() : assertObjectId(body.patientId, 'patientId');
  const patient = await User.findOne({ _id: patientId, role: 'patient' });
  if (!patient) throw new AppError('Patient not found', 404);

  const hospitalId = order ? order.hospital : req.authUser.hospital;
  if (!hospitalId) throw new AppError('Hospital scope is required', 403);

  const testName = cleanString(body.testName || order?.testName, {
    label: 'testName',
    min: 2,
    max: 160,
    required: true,
  });
  const testDate = body.testDate && isValidIsoDate(body.testDate) ? body.testDate : todayIsoDate();
  const verificationStatus =
    body.verificationStatus === 'verified' ? 'verified' : 'pending_signoff';
  const summaryNotes = cleanString(body.summaryNotes, { label: 'summaryNotes', max: 3000 }) || '';

  let metrics = [];
  if (body.metrics) {
    try {
      const parsed = typeof body.metrics === 'string' ? JSON.parse(body.metrics) : body.metrics;
      if (Array.isArray(parsed)) {
        metrics = parsed.slice(0, 40).map((m) => ({
          parameter: cleanString(m.parameter, { label: 'parameter', min: 1, max: 120, required: true }),
          value: cleanString(String(m.value), { label: 'value', min: 1, max: 80, required: true }),
          range: cleanString(m.range, { label: 'range', max: 120 }) || '',
          flag: ['Normal', 'Low', 'High', 'Borderline', 'Critical'].includes(m.flag) ? m.flag : 'Normal',
        }));
      }
    } catch {
      throw new AppError('metrics must be valid JSON array', 400);
    }
  }

  const fileStorage = req.file ? savePrivateUploadedFile(req.file) : null;

  const report = await LabReport.create({
    reportCode: makeCode('RPT'),
    hospital: hospitalId,
    labOrder: order?._id || null,
    patient: patient._id,
    doctor: order?.doctor || (body.doctorId ? assertObjectId(body.doctorId, 'doctorId') : null),
    testName,
    testDate,
    uploadedBy: req.authUser._id,
    verificationStatus,
    verifiedBy: verificationStatus === 'verified' ? req.authUser._id : null,
    verifiedAt: verificationStatus === 'verified' ? new Date() : null,
    summaryNotes,
    metrics,
    fileStorage,
    status: 'available',
  });

  if (order) {
    order.status = 'report_uploaded';
    order.processedBy = req.authUser._id;
    order.statusHistory.push({
      status: 'report_uploaded',
      updatedBy: req.authUser._id,
      note: `Report ${report.reportCode} uploaded`,
    });
    await order.save();
  }

  await recordAudit({
    req,
    action: 'report.upload',
    resourceType: 'LabReport',
    resourceId: report._id,
    hospital: hospitalId,
    metadata: { reportCode: report.reportCode, hasFile: Boolean(fileStorage), verificationStatus },
  });

  await createNotification({
    io: req.app.get('io'),
    recipient: patient._id,
    hospital: hospitalId,
    type: 'report',
    title: `Lab Report Ready: ${testName}`,
    message: `Your diagnostic report (${report.reportCode}) is now available in your portal.`,
    metadata: { reportId: report._id.toString(), reportCode: report.reportCode },
  });

  if (report.doctor) {
    await createNotification({
      io: req.app.get('io'),
      recipient: report.doctor,
      hospital: hospitalId,
      type: 'report',
      title: `Lab Report Uploaded: ${testName}`,
      message: `Report ${report.reportCode} is ready for clinical review.`,
      metadata: { reportId: report._id.toString() },
    });
  }

  await report.populate('patient', 'name email');
  await report.populate('doctor', 'name email');
  await report.populate('uploadedBy', 'name role');
  res.status(201).json({ success: true, report });
});

export const verifyReport = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'reportId');
  const report = await LabReport.findById(id);
  if (!report) throw new AppError('Lab report not found', 404);
  if (
    req.authUser.role !== 'super_admin' &&
    report.hospital.toString() !== req.authUser.hospital?.toString()
  ) {
    throw new AppError('You are not authorized to verify this report', 403);
  }
  report.verificationStatus = 'verified';
  report.verifiedBy = req.authUser._id;
  report.verifiedAt = new Date();
  await report.save();

  await recordAudit({
    req,
    action: 'report.verify',
    resourceType: 'LabReport',
    resourceId: report._id,
    hospital: report.hospital,
  });

  res.status(200).json({ success: true, report });
});

export const downloadReport = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'reportId');
  const report = await LabReport.findById(id).select('+fileStorage.storageKey +fileStorage.sha256');
  if (!report) throw new AppError('Lab report not found', 404);
  if (!canAccessReport(req.authUser, report)) {
    throw new AppError('You are not authorized to download this lab report', 403);
  }

  await recordAudit({
    req,
    action: 'report.download',
    resourceType: 'LabReport',
    resourceId: report._id,
    hospital: report.hospital,
  });

  streamPrivateFile(res, report.fileStorage);
});
