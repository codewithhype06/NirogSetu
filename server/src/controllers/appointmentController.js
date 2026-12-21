import { AppError } from '../middleware/errorHandler.js';
import { Appointment } from '../models/Appointment.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { User } from '../models/User.js';
import {
  ALLOWED_APPOINTMENT_TRANSITIONS,
  bookNewAppointment,
} from '../services/appointmentService.js';
import { recordAudit } from '../services/auditService.js';
import { createNotification, emitQueueUpdate } from '../services/notificationService.js';
import { generateDoctorSlotsForDate } from '../services/slotService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertObjectId,
  buildPaginatedResponse,
  cleanString,
  isValidIsoDate,
  parsePagination,
  parseSafeSort,
  todayIsoDate,
  validateObjectKeys,
} from '../utils/validation.js';

function populateAppointment(query) {
  return query
    .populate('patient', 'name email')
    .populate('doctor', 'name email')
    .populate('department', 'name floor')
    .populate('hospital', 'name code');
}

export const listAppointments = asyncHandler(async (req, res) => {
  const user = req.authUser;
  const { page, limit, skip } = parsePagination(req.query);
  const sort = parseSafeSort(req.query.sort, ['date', 'createdAt', 'tokenSequence', 'status'], {
    date: -1,
    tokenSequence: 1,
  });

  const filter = {};
  if (user.role === 'patient') {
    filter.patient = user._id;
  } else if (user.role === 'doctor') {
    filter.doctor = user._id;
  } else if (user.role === 'hospital_admin') {
    filter.hospital = user.hospital;
  } else if (user.role === 'super_admin') {
    if (req.query.hospitalId) {
      filter.hospital = assertObjectId(req.query.hospitalId, 'hospitalId');
    }
  } else {
    throw new AppError('You are not authorized to list appointments', 403);
  }

  if (req.query.status && ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'].includes(req.query.status)) {
    filter.status = req.query.status;
  }
  if (req.query.date && isValidIsoDate(req.query.date)) {
    filter.date = req.query.date;
  }
  if (req.query.doctorId && ['hospital_admin', 'super_admin'].includes(user.role)) {
    filter.doctor = assertObjectId(req.query.doctorId, 'doctorId');
  }

  const [items, total] = await Promise.all([
    populateAppointment(Appointment.find(filter).sort(sort).skip(skip).limit(limit)),
    Appointment.countDocuments(filter),
  ]);

  res.status(200).json({ success: true, ...buildPaginatedResponse(items, total, { page, limit }) });
});

export const getAppointmentById = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'appointmentId');
  const appointment = await populateAppointment(Appointment.findById(id));
  if (!appointment) throw new AppError('Appointment not found', 404);

  const user = req.authUser;
  const allowed =
    (user.role === 'patient' && appointment.patient._id.toString() === user._id.toString()) ||
    (user.role === 'doctor' && appointment.doctor._id.toString() === user._id.toString()) ||
    (user.role === 'hospital_admin' && appointment.hospital._id.toString() === user.hospital?.toString()) ||
    user.role === 'super_admin';
  if (!allowed) {
    throw new AppError('You are not authorized to view this appointment', 403);
  }

  res.status(200).json({ success: true, appointment });
});

export const createAppointment = asyncHandler(async (req, res) => {
  validateObjectKeys(req.body, ['doctorId', 'patientId', 'date', 'slotKey', 'reason'], 'Appointment');
  const doctorProfileId = assertObjectId(req.body.doctorId, 'doctorId');
  const date = req.body.date;
  const slotKey = cleanString(req.body.slotKey, { label: 'slotKey', min: 10, max: 30, required: true });
  const reason = cleanString(req.body.reason, { label: 'reason', max: 500 }) || 'OPD Consultation';

  let patientUserId = req.authUser._id;
  if (req.authUser.role === 'hospital_admin') {
    patientUserId = assertObjectId(req.body.patientId, 'patientId');
    const patientExists = await User.exists({ _id: patientUserId, role: 'patient', status: 'active' });
    if (!patientExists) throw new AppError('Active patient account not found', 404);
  } else if (req.authUser.role !== 'patient') {
    throw new AppError('Only patients or hospital admins can book appointments', 403);
  }

  const profile = await PatientProfile.findOne({ user: patientUserId }).select('_id');
  const created = await bookNewAppointment({
    io: req.app.get('io'),
    actorUser: req.authUser,
    patientUserId,
    patientProfileId: profile?._id || null,
    doctorProfileId,
    date,
    slotKey,
    reason,
  });

  const populated = await populateAppointment(Appointment.findById(created._id));
  res.status(201).json({ success: true, appointment: populated });
});

export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'appointmentId');
  validateObjectKeys(req.body, ['status', 'reason'], 'Appointment status');
  const nextStatus = req.body.status;
  if (!['confirmed', 'completed', 'cancelled', 'rejected'].includes(nextStatus)) {
    throw new AppError('Invalid appointment status', 400);
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) throw new AppError('Appointment not found', 404);

  const user = req.authUser;
  const isOwnerPatient = user.role === 'patient' && appointment.patient.toString() === user._id.toString();
  const isAssignedDoctor = user.role === 'doctor' && appointment.doctor.toString() === user._id.toString();
  const isHospitalAdmin =
    user.role === 'hospital_admin' && appointment.hospital.toString() === user.hospital?.toString();

  if (isOwnerPatient && nextStatus !== 'cancelled') {
    throw new AppError('Patients may only cancel their appointments', 403);
  }
  if (!isOwnerPatient && !isAssignedDoctor && !isHospitalAdmin) {
    throw new AppError('You are not authorized to update this appointment', 403);
  }

  const allowedNext = ALLOWED_APPOINTMENT_TRANSITIONS[appointment.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new AppError(`Cannot transition appointment from ${appointment.status} to ${nextStatus}`, 409);
  }

  appointment.status = nextStatus;
  if (nextStatus === 'cancelled' || nextStatus === 'rejected') {
    appointment.queueStatus = 'cancelled';
    appointment.cancelledBy = user._id;
    appointment.cancelledAt = new Date();
    appointment.cancellationReason = cleanString(req.body.reason, { label: 'reason', max: 300 });
  } else if (nextStatus === 'completed') {
    appointment.queueStatus = 'completed';
    appointment.completedAt = new Date();
  } else if (nextStatus === 'confirmed' && appointment.date === todayIsoDate()) {
    appointment.queueStatus = 'waiting';
  }

  await appointment.save();

  await createNotification({
    io: req.app.get('io'),
    recipient: appointment.patient,
    hospital: appointment.hospital,
    type: nextStatus === 'cancelled' ? 'cancelled' : 'appointment',
    title: `Appointment ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)} (${appointment.tokenNumber})`,
    message: `Your appointment on ${appointment.date} at ${appointment.time} is now ${nextStatus}.`,
    metadata: { appointmentId: appointment._id.toString(), status: nextStatus },
  });

  emitQueueUpdate(req.app.get('io'), appointment.doctor, {
    event: 'appointment_status_changed',
    date: appointment.date,
    appointmentId: appointment._id.toString(),
    status: nextStatus,
  });

  await recordAudit({
    req,
    action: `appointment.${nextStatus}`,
    resourceType: 'Appointment',
    resourceId: appointment._id,
    hospital: appointment.hospital,
  });

  const populated = await populateAppointment(Appointment.findById(appointment._id));
  res.status(200).json({ success: true, appointment: populated });
});

export const cancelAppointment = asyncHandler(async (req, res, next) => {
  req.body = { status: 'cancelled', reason: req.body?.reason };
  return updateAppointmentStatus(req, res, next);
});

export const rescheduleAppointment = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'appointmentId');
  validateObjectKeys(req.body, ['date', 'slotKey'], 'Reschedule');
  const { date, slotKey } = req.body;
  if (!isValidIsoDate(date) || date < todayIsoDate()) {
    throw new AppError('Please choose today or a future date in YYYY-MM-DD format', 400);
  }
  if (typeof slotKey !== 'string' || !slotKey) {
    throw new AppError('slotKey is required', 400);
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) throw new AppError('Appointment not found', 404);

  const user = req.authUser;
  const allowed =
    (user.role === 'patient' && appointment.patient.toString() === user._id.toString()) ||
    (user.role === 'hospital_admin' && appointment.hospital.toString() === user.hospital?.toString());
  if (!allowed) {
    throw new AppError('You are not authorized to reschedule this appointment', 403);
  }
  if (!['pending', 'confirmed'].includes(appointment.status)) {
    throw new AppError('Only pending or confirmed appointments can be rescheduled', 409);
  }

  const doctorProfile = await DoctorProfile.findById(appointment.doctorProfile);
  if (!doctorProfile || doctorProfile.status !== 'active') {
    throw new AppError('Doctor is currently unavailable', 409);
  }

  const slotData = await generateDoctorSlotsForDate(doctorProfile, date);
  const chosen = slotData.slots.find((s) => s.key === slotKey);
  if (!chosen || (!chosen.available && chosen.key !== appointment.slotKey)) {
    throw new AppError('Requested new slot is not available', 409);
  }

  appointment.date = date;
  appointment.time = chosen.label;
  appointment.slotKey = chosen.key;
  appointment.status = 'confirmed';
  appointment.queueStatus = date === todayIsoDate() ? 'waiting' : 'scheduled';
  await appointment.save();

  await createNotification({
    io: req.app.get('io'),
    recipient: appointment.patient,
    hospital: appointment.hospital,
    type: 'appointment',
    title: `Appointment Rescheduled (${appointment.tokenNumber})`,
    message: `Moved to ${date} at ${chosen.label}.`,
    metadata: { appointmentId: appointment._id.toString() },
  });

  emitQueueUpdate(req.app.get('io'), appointment.doctor, {
    event: 'appointment_rescheduled',
    date,
    appointmentId: appointment._id.toString(),
  });

  const populated = await populateAppointment(Appointment.findById(appointment._id));
  res.status(200).json({ success: true, appointment: populated });
});
