import { AppError } from '../middleware/errorHandler.js';
import { Appointment } from '../models/Appointment.js';
import { Consultation } from '../models/Consultation.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { FollowUp } from '../models/FollowUp.js';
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

export const listConsultations = asyncHandler(async (req, res) => {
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
    throw new AppError('You are not authorized to access consultations', 403);
  }

  if (req.query.patientId && user.role !== 'patient') {
    filter.patient = assertObjectId(req.query.patientId, 'patientId');
  }

  const [items, total] = await Promise.all([
    Consultation.find(filter)
      .populate('patient', 'name email')
      .populate('doctor', 'name email')
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Consultation.countDocuments(filter),
  ]);

  res.status(200).json({ success: true, ...buildPaginatedResponse(items, total, { page, limit }) });
});

export const getConsultationById = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'consultationId');
  const consultation = await Consultation.findById(id)
    .populate('patient', 'name email')
    .populate('doctor', 'name email');
  if (!consultation) throw new AppError('Consultation not found', 404);

  const user = req.authUser;
  const allowed =
    (user.role === 'patient' && consultation.patient._id.toString() === user._id.toString()) ||
    (user.role === 'doctor' && consultation.doctor._id.toString() === user._id.toString()) ||
    (user.role === 'hospital_admin' && consultation.hospital.toString() === user.hospital?.toString()) ||
    user.role === 'super_admin';
  if (!allowed) throw new AppError('You are not authorized to view this consultation', 403);

  res.status(200).json({ success: true, consultation });
});

export const createConsultation = asyncHandler(async (req, res) => {
  validateObjectKeys(
    req.body,
    [
      'patientId',
      'appointmentId',
      'chiefComplaint',
      'symptoms',
      'observations',
      'diagnosis',
      'instructions',
      'remarks',
      'followUpDate',
      'status',
    ],
    'Consultation'
  );

  const patientId = assertObjectId(req.body.patientId, 'patientId');
  const patient = await User.findOne({ _id: patientId, role: 'patient' });
  if (!patient) throw new AppError('Patient not found', 404);

  const doctorProfile = await DoctorProfile.findOne({ user: req.authUser._id }).populate('department', 'name');
  if (!doctorProfile) throw new AppError('Doctor profile not found', 404);

  let appointment = null;
  if (req.body.appointmentId) {
    const aptId = assertObjectId(req.body.appointmentId, 'appointmentId');
    appointment = await Appointment.findById(aptId);
    if (!appointment) throw new AppError('Appointment not found', 404);
    if (
      appointment.doctor.toString() !== req.authUser._id.toString() ||
      appointment.patient.toString() !== patientId
    ) {
      throw new AppError('Appointment does not match this doctor and patient', 403);
    }
  }

  let followUpDate = undefined;
  if (req.body.followUpDate) {
    if (!isValidIsoDate(req.body.followUpDate)) {
      throw new AppError('followUpDate must be in YYYY-MM-DD format', 400);
    }
    followUpDate = req.body.followUpDate;
  }

  const status = req.body.status || 'completed';
  if (!['draft', 'completed'].includes(status)) {
    throw new AppError('Invalid consultation status', 400);
  }

  const consultation = await Consultation.create({
    hospital: doctorProfile.hospital,
    appointment: appointment?._id || null,
    doctor: req.authUser._id,
    patient: patient._id,
    department: doctorProfile.department?.name || doctorProfile.specialty,
    date: todayIsoDate(),
    chiefComplaint: cleanString(req.body.chiefComplaint, { label: 'chiefComplaint', min: 2, max: 500, required: true }),
    symptoms: cleanString(req.body.symptoms, { label: 'symptoms', min: 2, max: 2000, required: true }),
    observations: cleanString(req.body.observations, { label: 'observations', min: 2, max: 2000, required: true }),
    diagnosis: cleanString(req.body.diagnosis, { label: 'diagnosis', min: 2, max: 1000, required: true }),
    instructions: cleanString(req.body.instructions, { label: 'instructions', min: 2, max: 2000, required: true }),
    remarks: cleanString(req.body.remarks, { label: 'remarks', max: 1000 }),
    followUpDate,
    status,
  });

  if (followUpDate && status === 'completed') {
    await FollowUp.create({
      hospital: doctorProfile.hospital,
      doctor: req.authUser._id,
      patient: patient._id,
      consultation: consultation._id,
      appointment: appointment?._id || null,
      title: `Follow-up: ${consultation.diagnosis.slice(0, 80)}`,
      followUpDate,
      status: 'upcoming',
      progress: 0,
      careInstructions: consultation.instructions,
      recoveryNotes: consultation.remarks || '',
    });
  }

  await recordAudit({
    req,
    action: 'consultation.create',
    resourceType: 'Consultation',
    resourceId: consultation._id,
    hospital: doctorProfile.hospital,
    metadata: { patientId, status },
  });

  await createNotification({
    io: req.app.get('io'),
    recipient: patient._id,
    hospital: doctorProfile.hospital,
    type: 'followup',
    title: 'Consultation Summary Recorded',
    message: `${req.authUser.name} recorded your consultation note${followUpDate ? ` (follow-up on ${followUpDate})` : ''}.`,
    metadata: { consultationId: consultation._id.toString() },
  });

  await consultation.populate('patient', 'name email');
  await consultation.populate('doctor', 'name email');
  res.status(201).json({ success: true, consultation });
});

export const updateConsultation = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'consultationId');
  validateObjectKeys(
    req.body,
    ['chiefComplaint', 'symptoms', 'observations', 'diagnosis', 'instructions', 'remarks', 'followUpDate', 'status'],
    'Consultation update'
  );
  const consultation = await Consultation.findById(id);
  if (!consultation) throw new AppError('Consultation not found', 404);
  if (consultation.doctor.toString() !== req.authUser._id.toString()) {
    throw new AppError('Only the authoring doctor may update this consultation', 403);
  }

  for (const field of ['chiefComplaint', 'symptoms', 'observations', 'diagnosis', 'instructions', 'remarks']) {
    if (req.body[field] !== undefined) {
      consultation[field] = cleanString(req.body[field], { label: field, min: field === 'remarks' ? 0 : 2, max: 2000 });
    }
  }
  if (req.body.followUpDate !== undefined) {
    if (req.body.followUpDate && !isValidIsoDate(req.body.followUpDate)) {
      throw new AppError('followUpDate must be YYYY-MM-DD', 400);
    }
    consultation.followUpDate = req.body.followUpDate || undefined;
  }
  if (req.body.status !== undefined) {
    if (!['draft', 'completed', 'amended'].includes(req.body.status)) {
      throw new AppError('Invalid consultation status', 400);
    }
    consultation.status = req.body.status;
  } else if (consultation.status === 'completed') {
    consultation.status = 'amended';
  }

  await consultation.save();
  await recordAudit({
    req,
    action: 'consultation.update',
    resourceType: 'Consultation',
    resourceId: consultation._id,
    hospital: consultation.hospital,
  });
  res.status(200).json({ success: true, consultation });
});
