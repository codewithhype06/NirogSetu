import crypto from 'node:crypto';
import { AppError } from '../middleware/errorHandler.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { Prescription } from '../models/Prescription.js';
import { User } from '../models/User.js';
import { recordAudit } from '../services/auditService.js';
import { createNotification } from '../services/notificationService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertObjectId,
  buildPaginatedResponse,
  cleanString,
  isValidIsoDate,
  parsePagination,
  todayIsoDate,
  validateObjectKeys,
} from '../utils/validation.js';

function makeCode(prefix) {
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export const listPrescriptions = asyncHandler(async (req, res) => {
  const user = req.authUser;
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};

  if (user.role === 'patient') {
    filter.patient = user._id;
  } else if (user.role === 'doctor') {
    filter.doctor = user._id;
  } else if (user.role === 'hospital_admin') {
    filter.hospital = user.hospital;
  } else if (user.role === 'super_admin') {
    if (req.query.hospitalId) filter.hospital = assertObjectId(req.query.hospitalId, 'hospitalId');
  } else {
    throw new AppError('You are not authorized to access prescriptions', 403);
  }

  if (req.query.patientId && user.role !== 'patient') {
    filter.patient = assertObjectId(req.query.patientId, 'patientId');
  }

  const [items, total] = await Promise.all([
    Prescription.find(filter)
      .populate('patient', 'name email')
      .populate('doctor', 'name email')
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Prescription.countDocuments(filter),
  ]);

  res.status(200).json({ success: true, ...buildPaginatedResponse(items, total, { page, limit }) });
});

export const getPrescriptionById = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'prescriptionId');
  const prescription = await Prescription.findById(id)
    .populate('patient', 'name email')
    .populate('doctor', 'name email');
  if (!prescription) throw new AppError('Prescription not found', 404);

  const user = req.authUser;
  const allowed =
    (user.role === 'patient' && prescription.patient._id.toString() === user._id.toString()) ||
    (user.role === 'doctor' && prescription.doctor._id.toString() === user._id.toString()) ||
    (user.role === 'hospital_admin' && prescription.hospital.toString() === user.hospital?.toString()) ||
    user.role === 'super_admin';
  if (!allowed) throw new AppError('You are not authorized to view this prescription', 403);

  res.status(200).json({ success: true, prescription });
});

export const createPrescription = asyncHandler(async (req, res) => {
  validateObjectKeys(
    req.body,
    ['patientId', 'consultationId', 'appointmentId', 'diagnosis', 'medicines', 'advice', 'nextVisitDate'],
    'Prescription'
  );

  const patientId = assertObjectId(req.body.patientId, 'patientId');
  const patient = await User.findOne({ _id: patientId, role: 'patient' });
  if (!patient) throw new AppError('Patient not found', 404);

  const doctorProfile = await DoctorProfile.findOne({ user: req.authUser._id }).populate('department', 'name');
  if (!doctorProfile) throw new AppError('Doctor profile not found', 404);

  if (!Array.isArray(req.body.medicines) || req.body.medicines.length === 0 || req.body.medicines.length > 30) {
    throw new AppError('At least one medicine (max 30) is required', 400);
  }

  const medicines = req.body.medicines.map((med, idx) => {
    validateObjectKeys(med, ['name', 'dosage', 'frequency', 'duration', 'instructions'], `Medicine #${idx + 1}`);
    return {
      name: cleanString(med.name, { label: `Medicine #${idx + 1} name`, min: 1, max: 160, required: true }),
      dosage: cleanString(med.dosage, { label: `Medicine #${idx + 1} dosage`, min: 1, max: 120, required: true }),
      frequency: cleanString(med.frequency, { label: `Medicine #${idx + 1} frequency`, max: 120 }) || 'As directed',
      duration: cleanString(med.duration, { label: `Medicine #${idx + 1} duration`, min: 1, max: 120, required: true }),
      instructions: cleanString(med.instructions, { label: `Medicine #${idx + 1} instructions`, max: 400 }) || '',
    };
  });

  let nextVisitDate = undefined;
  if (req.body.nextVisitDate) {
    if (!isValidIsoDate(req.body.nextVisitDate)) {
      throw new AppError('nextVisitDate must be in YYYY-MM-DD format', 400);
    }
    nextVisitDate = req.body.nextVisitDate;
  }

  const prescription = await Prescription.create({
    prescriptionCode: makeCode('RX'),
    hospital: doctorProfile.hospital,
    consultation: req.body.consultationId ? assertObjectId(req.body.consultationId, 'consultationId') : null,
    appointment: req.body.appointmentId ? assertObjectId(req.body.appointmentId, 'appointmentId') : null,
    doctor: req.authUser._id,
    doctorQualification: (doctorProfile.qualifications || []).join(', '),
    department: doctorProfile.department?.name || doctorProfile.specialty,
    patient: patient._id,
    date: todayIsoDate(),
    diagnosis: cleanString(req.body.diagnosis, { label: 'diagnosis', min: 2, max: 500, required: true }),
    medicines,
    advice: cleanString(req.body.advice, { label: 'advice', max: 2000 }) || '',
    nextVisitDate,
    status: 'active',
  });

  await recordAudit({
    req,
    action: 'prescription.create',
    resourceType: 'Prescription',
    resourceId: prescription._id,
    hospital: doctorProfile.hospital,
    metadata: { prescriptionCode: prescription.prescriptionCode, patientId, medicineCount: medicines.length },
  });

  await createNotification({
    io: req.app.get('io'),
    recipient: patient._id,
    hospital: doctorProfile.hospital,
    type: 'prescription',
    title: `New Prescription ${prescription.prescriptionCode}`,
    message: `${req.authUser.name} issued a digital prescription for you.`,
    metadata: { prescriptionId: prescription._id.toString(), prescriptionCode: prescription.prescriptionCode },
  });

  await prescription.populate('patient', 'name email');
  await prescription.populate('doctor', 'name email');
  res.status(201).json({ success: true, prescription });
});

export const updatePrescriptionStatus = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'prescriptionId');
  validateObjectKeys(req.body, ['status'], 'Prescription status');
  if (!['active', 'completed', 'cancelled'].includes(req.body.status)) {
    throw new AppError('Invalid prescription status', 400);
  }
  const prescription = await Prescription.findById(id);
  if (!prescription) throw new AppError('Prescription not found', 404);
  if (prescription.doctor.toString() !== req.authUser._id.toString()) {
    throw new AppError('Only the prescribing doctor may update this prescription', 403);
  }
  prescription.status = req.body.status;
  await prescription.save();
  await recordAudit({
    req,
    action: 'prescription.status.update',
    resourceType: 'Prescription',
    resourceId: prescription._id,
    hospital: prescription.hospital,
    metadata: { status: prescription.status },
  });
  res.status(200).json({ success: true, prescription });
});
