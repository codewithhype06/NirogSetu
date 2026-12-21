import { AppError } from '../middleware/errorHandler.js';
import { Appointment } from '../models/Appointment.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { TokenCounter } from '../models/TokenCounter.js';
import { createNotification, emitQueueUpdate } from './notificationService.js';
import { generateDoctorSlotsForDate } from './slotService.js';
import { isValidIsoDate, todayIsoDate } from '../utils/validation.js';

export const ALLOWED_APPOINTMENT_TRANSITIONS = Object.freeze({
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
  rejected: [],
});

export async function generateNextToken(doctorUserId, dateIso) {
  const counter = await TokenCounter.findOneAndUpdate(
    { doctor: doctorUserId, date: dateIso },
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true }
  );
  const seq = counter.seq;
  return {
    tokenSequence: seq,
    tokenNumber: `T-${String(seq).padStart(3, '0')}`,
  };
}

export async function bookNewAppointment({
  io = null,
  actorUser,
  patientUserId,
  patientProfileId = null,
  doctorProfileId,
  date,
  slotKey,
  reason = 'OPD Consultation',
}) {
  if (!isValidIsoDate(date)) {
    throw new AppError('Appointment date must be in YYYY-MM-DD format', 400);
  }
  const today = todayIsoDate();
  if (date < today) {
    throw new AppError('Cannot book an appointment in the past', 400);
  }

  const doctorProfile = await DoctorProfile.findOne({
    $or: [{ _id: doctorProfileId }, { user: doctorProfileId }],
    status: 'active',
  }).populate('user', 'name email role status hospital').populate('department', 'name');

  if (!doctorProfile || !doctorProfile.user || doctorProfile.user.status !== 'active') {
    throw new AppError('Selected doctor is not available for booking', 404);
  }

  if (
    actorUser.role === 'hospital_admin' &&
    doctorProfile.hospital.toString() !== actorUser.hospital?.toString()
  ) {
    throw new AppError('Cannot book appointments for a doctor in another hospital', 403);
  }

  const slotData = await generateDoctorSlotsForDate(doctorProfile, date);
  const requestedSlot = slotData.slots.find((s) => s.key === slotKey);
  if (!requestedSlot) {
    throw new AppError('Requested time slot does not exist in doctor schedule', 400);
  }
  if (!requestedSlot.available) {
    const statusCode = requestedSlot.reason === 'Booked' ? 409 : 400;
    throw new AppError(`Selected slot is not available (${requestedSlot.reason})`, statusCode);
  }

  // Prevent patient duplicate booking at same slot (also reinforced by DB partial unique index)
  const duplicate = await Appointment.exists({
    doctor: doctorProfile.user._id,
    date,
    slotKey: requestedSlot.key,
    status: { $in: ['pending', 'confirmed'] },
  });
  if (duplicate) {
    throw new AppError('This time slot is already booked', 409);
  }

  const { tokenSequence, tokenNumber } = await generateNextToken(doctorProfile.user._id, date);

  const appointment = await Appointment.create({
    hospital: doctorProfile.hospital,
    department: doctorProfile.department?._id || null,
    departmentName: doctorProfile.department?.name || doctorProfile.specialty,
    doctor: doctorProfile.user._id,
    doctorProfile: doctorProfile._id,
    patient: patientUserId,
    patientProfile: patientProfileId,
    date,
    time: requestedSlot.label,
    slotKey: requestedSlot.key,
    tokenSequence,
    tokenNumber,
    status: 'confirmed',
    queueStatus: date === today ? 'waiting' : 'scheduled',
    reason: reason || 'OPD Consultation',
    fee: doctorProfile.fee || 0,
    createdBy: actorUser._id,
  });

  await createNotification({
    io,
    recipient: patientUserId,
    hospital: doctorProfile.hospital,
    type: 'appointment',
    title: `Appointment Confirmed (${tokenNumber})`,
    message: `Booked with ${doctorProfile.user.name} on ${date} at ${requestedSlot.label}.`,
    metadata: { appointmentId: appointment._id.toString(), tokenNumber },
  });

  await createNotification({
    io,
    recipient: doctorProfile.user._id,
    hospital: doctorProfile.hospital,
    type: 'appointment',
    title: `New OPD Booking (${tokenNumber})`,
    message: `Patient scheduled on ${date} at ${requestedSlot.label}.`,
    metadata: { appointmentId: appointment._id.toString(), tokenNumber },
  });

  emitQueueUpdate(io, doctorProfile.user._id, {
    event: 'appointment_booked',
    date,
    tokenNumber,
    appointmentId: appointment._id.toString(),
  });

  return appointment;
}
