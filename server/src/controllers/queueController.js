import { AppError } from '../middleware/errorHandler.js';
import { Appointment } from '../models/Appointment.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { createNotification, emitQueueUpdate } from '../services/notificationService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertObjectId,
  cleanString,
  isValidIsoDate,
  todayIsoDate,
  validateObjectKeys,
} from '../utils/validation.js';

const ALLOWED_QUEUE_TRANSITIONS = Object.freeze({
  scheduled: ['waiting', 'in_consultation', 'skipped', 'no_show', 'cancelled'],
  waiting: ['in_consultation', 'skipped', 'no_show', 'completed', 'cancelled'],
  in_consultation: ['completed', 'skipped'],
  skipped: ['waiting', 'in_consultation', 'no_show', 'completed', 'cancelled'],
  no_show: ['waiting'],
  completed: [],
  cancelled: [],
});

async function resolveDoctorUserId(doctorParam) {
  const id = assertObjectId(doctorParam, 'doctorId');
  const profile = await DoctorProfile.findOne({ $or: [{ _id: id }, { user: id }] }).select('user hospital availability.slotDuration');
  if (!profile) {
    throw new AppError('Doctor not found', 404);
  }
  return profile;
}

function buildQueueMetrics(queueDocs, slotMinutes = 15, viewerPatientId = null) {
  const serving = queueDocs.find((a) => a.queueStatus === 'in_consultation') || null;
  const completedCount = queueDocs.filter((a) => a.queueStatus === 'completed').length;
  const waitingCount = queueDocs.filter((a) => a.queueStatus === 'waiting').length;

  const items = queueDocs.map((doc) => {
    const isMine = viewerPatientId && doc.patient?._id?.toString() === viewerPatientId;
    if (viewerPatientId && !isMine) {
      // Minimize PHI exposed to other patients viewing the OPD token board
      return {
        id: doc._id.toString(),
        tokenNumber: doc.tokenNumber,
        tokenSequence: doc.tokenSequence,
        time: doc.time,
        queueStatus: doc.queueStatus,
        isMine: false,
      };
    }
    return {
      ...doc.toJSON(),
      id: doc._id.toString(),
      isMine: Boolean(isMine),
    };
  });

  return {
    totalTokens: queueDocs.length,
    completedCount,
    waitingCount,
    servingToken: serving?.tokenNumber || null,
    servingAppointmentId: serving?._id?.toString() || null,
    estimatedMinutesPerPatient: slotMinutes,
    items,
  };
}

export const getDoctorQueue = asyncHandler(async (req, res) => {
  const profile = await resolveDoctorUserId(req.params.doctorId);
  const date = req.query.date || todayIsoDate();
  if (!isValidIsoDate(date)) {
    throw new AppError('date must be in YYYY-MM-DD format', 400);
  }

  const user = req.authUser;
  let viewerPatientId = null;
  if (user.role === 'doctor') {
    if (user._id.toString() !== profile.user.toString()) {
      throw new AppError('Doctors can only access their own queue', 403);
    }
  } else if (user.role === 'hospital_admin') {
    if (user.hospital?.toString() !== profile.hospital.toString()) {
      throw new AppError('You are not authorized to view this hospital queue', 403);
    }
  } else if (user.role === 'patient') {
    const hasBooking = await Appointment.exists({
      patient: user._id,
      doctor: profile.user,
      date,
      status: { $in: ['pending', 'confirmed', 'completed'] },
    });
    if (!hasBooking) {
      throw new AppError('You do not have an appointment in this queue', 403);
    }
    viewerPatientId = user._id.toString();
  } else if (user.role !== 'super_admin') {
    throw new AppError('Unauthorized to access queue', 403);
  }

  const docs = await Appointment.find({
    doctor: profile.user,
    date,
    status: { $ne: 'cancelled' },
  })
    .populate('patient', 'name')
    .populate('doctor', 'name')
    .sort({ tokenSequence: 1 });

  const metrics = buildQueueMetrics(docs, profile.availability?.slotDuration || 15, viewerPatientId);
  res.status(200).json({ success: true, date, doctorId: profile.user.toString(), ...metrics });
});

export const getMyPatientQueue = asyncHandler(async (req, res) => {
  const date = req.query.date || todayIsoDate();
  if (!isValidIsoDate(date)) {
    throw new AppError('date must be in YYYY-MM-DD format', 400);
  }

  const myAppointment = await Appointment.findOne({
    patient: req.authUser._id,
    date,
    status: { $in: ['pending', 'confirmed'] },
  })
    .populate('doctor', 'name')
    .populate('department', 'name')
    .sort({ tokenSequence: 1 });

  if (!myAppointment) {
    res.status(200).json({ success: true, date, activeAppointment: null, queue: null });
    return;
  }

  const doctorProfile = await DoctorProfile.findById(myAppointment.doctorProfile).select('availability.slotDuration');
  const slotMinutes = doctorProfile?.availability?.slotDuration || 15;

  const docs = await Appointment.find({
    doctor: myAppointment.doctor._id,
    date,
    status: { $ne: 'cancelled' },
  }).sort({ tokenSequence: 1 });

  const aheadCount = docs.filter(
    (a) =>
      ['waiting', 'in_consultation'].includes(a.queueStatus) &&
      a.tokenSequence < myAppointment.tokenSequence
  ).length;

  const estimatedWaitMinutes =
    myAppointment.queueStatus === 'in_consultation' ? 0 : aheadCount * slotMinutes;

  const metrics = buildQueueMetrics(docs, slotMinutes, req.authUser._id.toString());

  res.status(200).json({
    success: true,
    date,
    activeAppointment: myAppointment,
    patientsAhead: aheadCount,
    estimatedWaitMinutes,
    queue: metrics,
  });
});

export const callNextPatient = asyncHandler(async (req, res) => {
  const profile = await resolveDoctorUserId(req.params.doctorId);
  const date = req.body?.date || todayIsoDate();
  if (!isValidIsoDate(date)) {
    throw new AppError('date must be in YYYY-MM-DD format', 400);
  }

  const user = req.authUser;
  const isOwnerDoctor = user.role === 'doctor' && user._id.toString() === profile.user.toString();
  const isHospitalAdmin =
    user.role === 'hospital_admin' && user.hospital?.toString() === profile.hospital.toString();
  if (!isOwnerDoctor && !isHospitalAdmin) {
    throw new AppError('You are not authorized to advance this queue', 403);
  }

  const queueDocs = await Appointment.find({
    doctor: profile.user,
    date,
    status: { $in: ['pending', 'confirmed'] },
  }).sort({ tokenSequence: 1 });

  const current = queueDocs.find((a) => a.queueStatus === 'in_consultation');
  const nextWaiting = queueDocs.find((a) => a.queueStatus === 'waiting' || a.queueStatus === 'scheduled');

  if (!current && !nextWaiting) {
    res.status(200).json({
      success: true,
      message: 'No waiting patients in the queue',
      current: null,
      completed: null,
    });
    return;
  }

  if (current) {
    current.queueStatus = 'completed';
    current.status = 'completed';
    current.completedAt = new Date();
    await current.save();
  }

  if (nextWaiting) {
    nextWaiting.queueStatus = 'in_consultation';
    nextWaiting.status = 'confirmed';
    await nextWaiting.save();

    await createNotification({
      io: req.app.get('io'),
      recipient: nextWaiting.patient,
      hospital: nextWaiting.hospital,
      type: 'queue',
      title: `Now Serving ${nextWaiting.tokenNumber}`,
      message: 'Please proceed to the consultation room.',
      metadata: { appointmentId: nextWaiting._id.toString(), tokenNumber: nextWaiting.tokenNumber },
    });
  }

  emitQueueUpdate(req.app.get('io'), profile.user, {
    event: 'queue_advanced',
    date,
    servingToken: nextWaiting?.tokenNumber || null,
    completedToken: current?.tokenNumber || null,
  });

  res.status(200).json({
    success: true,
    completed: current,
    current: nextWaiting || null,
  });
});

export const updateQueueStatus = asyncHandler(async (req, res) => {
  const appointmentId = assertObjectId(req.params.appointmentId, 'appointmentId');
  validateObjectKeys(req.body, ['queueStatus', 'skipReason'], 'Queue status');
  const nextQueueStatus = req.body.queueStatus;
  if (!Object.keys(ALLOWED_QUEUE_TRANSITIONS).includes(nextQueueStatus)) {
    throw new AppError('Invalid queueStatus value', 400);
  }

  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) throw new AppError('Appointment not found', 404);

  const user = req.authUser;
  const isOwnerDoctor = user.role === 'doctor' && user._id.toString() === appointment.doctor.toString();
  const isHospitalAdmin =
    user.role === 'hospital_admin' && user.hospital?.toString() === appointment.hospital.toString();
  if (!isOwnerDoctor && !isHospitalAdmin) {
    throw new AppError('You are not authorized to update this queue token', 403);
  }

  const allowed = ALLOWED_QUEUE_TRANSITIONS[appointment.queueStatus] || [];
  if (!allowed.includes(nextQueueStatus)) {
    throw new AppError(
      `Invalid queue transition from ${appointment.queueStatus} to ${nextQueueStatus}`,
      409
    );
  }

  if (nextQueueStatus === 'in_consultation') {
    const anotherActive = await Appointment.exists({
      doctor: appointment.doctor,
      date: appointment.date,
      queueStatus: 'in_consultation',
      _id: { $ne: appointment._id },
    });
    if (anotherActive) {
      throw new AppError('Another patient is already in consultation. Complete or skip that token first.', 409);
    }
  }

  appointment.queueStatus = nextQueueStatus;
  if (nextQueueStatus === 'skipped') {
    appointment.skipReason = cleanString(req.body.skipReason, { label: 'skipReason', max: 300 }) || 'Patient stepped out';
  }
  if (nextQueueStatus === 'completed') {
    appointment.status = 'completed';
    appointment.completedAt = new Date();
  } else if (nextQueueStatus === 'cancelled') {
    appointment.status = 'cancelled';
    appointment.cancelledAt = new Date();
    appointment.cancelledBy = user._id;
  }
  await appointment.save();

  emitQueueUpdate(req.app.get('io'), appointment.doctor, {
    event: 'queue_status_updated',
    date: appointment.date,
    appointmentId: appointment._id.toString(),
    tokenNumber: appointment.tokenNumber,
    queueStatus: nextQueueStatus,
  });

  if (nextQueueStatus === 'in_consultation') {
    await createNotification({
      io: req.app.get('io'),
      recipient: appointment.patient,
      hospital: appointment.hospital,
      type: 'queue',
      title: `Now Serving ${appointment.tokenNumber}`,
      message: 'Please proceed to the consultation room.',
      metadata: { appointmentId: appointment._id.toString() },
    });
  }

  res.status(200).json({ success: true, appointment });
});
