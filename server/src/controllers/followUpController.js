import { AppError } from '../middleware/errorHandler.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { FollowUp } from '../models/FollowUp.js';
import { User } from '../models/User.js';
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

export const listFollowUps = asyncHandler(async (req, res) => {
  const user = req.authUser;
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};

  if (user.role === 'patient') filter.patient = user._id;
  else if (user.role === 'doctor') filter.doctor = user._id;
  else if (user.role === 'hospital_admin') filter.hospital = user.hospital;
  else if (user.role === 'super_admin') {
    if (req.query.hospitalId) filter.hospital = assertObjectId(req.query.hospitalId, 'hospitalId');
  } else {
    throw new AppError('Unauthorized to access follow-ups', 403);
  }

  const [items, total] = await Promise.all([
    FollowUp.find(filter)
      .populate('patient', 'name email')
      .populate('doctor', 'name email')
      .sort({ followUpDate: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    FollowUp.countDocuments(filter),
  ]);

  res.status(200).json({ success: true, ...buildPaginatedResponse(items, total, { page, limit }) });
});

export const createFollowUp = asyncHandler(async (req, res) => {
  validateObjectKeys(
    req.body,
    ['patientId', 'consultationId', 'appointmentId', 'title', 'followUpDate', 'progress', 'careInstructions', 'recoveryNotes', 'reminders'],
    'Follow-up'
  );
  const patientId = assertObjectId(req.body.patientId, 'patientId');
  const patient = await User.findOne({ _id: patientId, role: 'patient' });
  if (!patient) throw new AppError('Patient not found', 404);

  if (!isValidIsoDate(req.body.followUpDate)) {
    throw new AppError('followUpDate must be in YYYY-MM-DD format', 400);
  }

  const doctorProfile = await DoctorProfile.findOne({ user: req.authUser._id });
  if (!doctorProfile) throw new AppError('Doctor profile not found', 404);

  const progress = req.body.progress !== undefined ? Number(req.body.progress) : 0;
  if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
    throw new AppError('progress must be between 0 and 100', 400);
  }

  const reminders = Array.isArray(req.body.reminders)
    ? req.body.reminders.slice(0, 20).map((r) => ({
        label: cleanString(r.label, { label: 'reminder label', min: 1, max: 160, required: true }),
        time: cleanString(r.time, { label: 'reminder time', max: 40 }) || '09:00 AM',
        takenToday: Boolean(r.takenToday),
      }))
    : [];

  const followUp = await FollowUp.create({
    hospital: doctorProfile.hospital,
    doctor: req.authUser._id,
    patient: patient._id,
    consultation: req.body.consultationId ? assertObjectId(req.body.consultationId, 'consultationId') : null,
    appointment: req.body.appointmentId ? assertObjectId(req.body.appointmentId, 'appointmentId') : null,
    title: cleanString(req.body.title, { label: 'title', min: 2, max: 160, required: true }),
    followUpDate: req.body.followUpDate,
    status: 'upcoming',
    progress,
    careInstructions: cleanString(req.body.careInstructions, { label: 'careInstructions', max: 2000 }),
    recoveryNotes: cleanString(req.body.recoveryNotes, { label: 'recoveryNotes', max: 2000 }),
    reminders,
  });

  await createNotification({
    io: req.app.get('io'),
    recipient: patient._id,
    hospital: doctorProfile.hospital,
    type: 'followup',
    title: 'Follow-up Care Plan Scheduled',
    message: `${req.authUser.name} scheduled "${followUp.title}" for ${followUp.followUpDate}.`,
    metadata: { followUpId: followUp._id.toString() },
  });

  await followUp.populate('patient', 'name email');
  await followUp.populate('doctor', 'name email');
  res.status(201).json({ success: true, followUp });
});

export const updateFollowUp = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'followUpId');
  validateObjectKeys(req.body, ['title', 'followUpDate', 'status', 'progress', 'careInstructions', 'recoveryNotes'], 'Follow-up update');
  const followUp = await FollowUp.findById(id);
  if (!followUp) throw new AppError('Follow-up not found', 404);
  if (followUp.doctor.toString() !== req.authUser._id.toString()) {
    throw new AppError('Only the assigned doctor may update this follow-up', 403);
  }
  if (req.body.title !== undefined) followUp.title = cleanString(req.body.title, { label: 'title', min: 2, max: 160, required: true });
  if (req.body.followUpDate !== undefined) {
    if (!isValidIsoDate(req.body.followUpDate)) throw new AppError('followUpDate must be YYYY-MM-DD', 400);
    followUp.followUpDate = req.body.followUpDate;
  }
  if (req.body.status !== undefined) {
    if (!['upcoming', 'completed', 'missed', 'cancelled'].includes(req.body.status)) {
      throw new AppError('Invalid follow-up status', 400);
    }
    followUp.status = req.body.status;
  }
  if (req.body.progress !== undefined) {
    const p = Number(req.body.progress);
    if (!Number.isFinite(p) || p < 0 || p > 100) throw new AppError('progress must be 0–100', 400);
    followUp.progress = p;
  }
  if (req.body.careInstructions !== undefined) {
    followUp.careInstructions = cleanString(req.body.careInstructions, { label: 'careInstructions', max: 2000 });
  }
  if (req.body.recoveryNotes !== undefined) {
    followUp.recoveryNotes = cleanString(req.body.recoveryNotes, { label: 'recoveryNotes', max: 2000 });
  }
  await followUp.save();
  res.status(200).json({ success: true, followUp });
});

export const toggleFollowUpReminder = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'followUpId');
  const reminderId = assertObjectId(req.params.reminderId, 'reminderId');
  const followUp = await FollowUp.findById(id);
  if (!followUp) throw new AppError('Follow-up not found', 404);
  if (followUp.patient.toString() !== req.authUser._id.toString()) {
    throw new AppError('Only the owning patient may toggle medication reminders', 403);
  }
  const reminder = followUp.reminders.id(reminderId);
  if (!reminder) throw new AppError('Reminder not found', 404);
  reminder.takenToday = !reminder.takenToday;
  reminder.lastTakenDate = reminder.takenToday ? todayIsoDate() : undefined;
  await followUp.save();
  res.status(200).json({ success: true, followUp });
});
