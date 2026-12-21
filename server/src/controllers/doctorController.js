import bcrypt from 'bcrypt';
import { AppError } from '../middleware/errorHandler.js';
import { Department } from '../models/Department.js';
import { DoctorProfile, WORKING_DAYS } from '../models/DoctorProfile.js';
import { User } from '../models/User.js';
import { recordAudit } from '../services/auditService.js';
import { generateDoctorSlotsForDate, toMinutes } from '../services/slotService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertObjectId,
  buildPaginatedResponse,
  cleanString,
  escapeRegex,
  isValidIsoDate,
  isValidTime24,
  parsePagination,
  parseSafeSort,
  todayIsoDate,
  validateObjectKeys,
} from '../utils/validation.js';

function formatDoctor(profile) {
  const json = profile.toJSON();
  return {
    ...json,
    id: profile._id.toString(),
    userId: profile.user?._id ? profile.user._id.toString() : profile.user?.toString(),
    name: profile.user?.name || '',
    email: profile.user?.email || '',
    accountStatus: profile.user?.status || 'active',
    departmentName: profile.department?.name || profile.specialty,
    hospitalName: profile.hospital?.name || undefined,
  };
}

export const listDoctors = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const sort = parseSafeSort(req.query.sort, ['specialty', 'fee', 'experience', 'createdAt'], {
    createdAt: -1,
  });
  const filter = {};

  if (req.authUser?.role === 'hospital_admin' && req.authUser.hospital) {
    filter.hospital = req.authUser.hospital;
  } else if (req.query.hospitalId) {
    filter.hospital = assertObjectId(req.query.hospitalId, 'hospitalId');
  }

  if (req.query.departmentId) {
    filter.department = assertObjectId(req.query.departmentId, 'departmentId');
  }
  if (req.query.specialty) {
    filter.specialty = new RegExp(escapeRegex(String(req.query.specialty).slice(0, 80)), 'i');
  }

  if (!req.authUser || !['hospital_admin', 'super_admin'].includes(req.authUser.role)) {
    filter.status = 'active';
  } else if (req.query.status && ['active', 'inactive'].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search).slice(0, 80)), 'i');
    const matchingUsers = await User.find({ role: 'doctor', name: rx }).select('_id');
    filter.$or = [{ specialty: rx }, { user: { $in: matchingUsers.map((u) => u._id) } }];
  }

  const [profiles, total] = await Promise.all([
    DoctorProfile.find(filter)
      .populate('user', 'name email status')
      .populate('department', 'name floor')
      .populate('hospital', 'name code address.city')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    DoctorProfile.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    ...buildPaginatedResponse(profiles.map(formatDoctor), total, { page, limit }),
  });
});

export const getMyDoctorProfile = asyncHandler(async (req, res) => {
  const profile = await DoctorProfile.findOne({ user: req.authUser._id })
    .populate('user', 'name email status')
    .populate('department', 'name floor')
    .populate('hospital', 'name code address.city');
  if (!profile) {
    throw new AppError('Doctor profile not found', 404);
  }
  res.status(200).json({ success: true, doctor: formatDoctor(profile) });
});

export const getDoctorById = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.doctorId, 'doctorId');
  const profile = await DoctorProfile.findOne({
    $or: [{ _id: id }, { user: id }],
  })
    .populate('user', 'name email status')
    .populate('department', 'name floor')
    .populate('hospital', 'name code address.city');
  if (!profile) {
    throw new AppError('Doctor not found', 404);
  }
  if (
    profile.status !== 'active' &&
    !['hospital_admin', 'super_admin'].includes(req.authUser?.role) &&
    req.authUser?._id.toString() !== profile.user._id.toString()
  ) {
    throw new AppError('Doctor not found', 404);
  }
  res.status(200).json({ success: true, doctor: formatDoctor(profile) });
});

export const getDoctorSlots = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.doctorId, 'doctorId');
  const date = req.query.date || todayIsoDate();
  const profile = await DoctorProfile.findOne({
    $or: [{ _id: id }, { user: id }],
    status: 'active',
  });
  if (!profile) {
    throw new AppError('Doctor not found', 404);
  }
  const slotData = await generateDoctorSlotsForDate(profile, date);
  res.status(200).json({ success: true, ...slotData });
});

export const createDoctor = asyncHandler(async (req, res) => {
  validateObjectKeys(
    req.body,
    [
      'name',
      'email',
      'password',
      'licenseNumber',
      'specialty',
      'departmentId',
      'qualifications',
      'experience',
      'fee',
      'phone',
      'bio',
      'hospitalId',
      'availability',
    ],
    'Doctor'
  );

  const hospitalId =
    req.authUser.role === 'super_admin'
      ? assertObjectId(req.body.hospitalId, 'hospitalId')
      : req.authUser.hospital?.toString();
  if (!hospitalId) {
    throw new AppError('Hospital scope is required', 403);
  }

  const email = cleanString(req.body.email, { label: 'email', min: 5, max: 254, required: true }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError('A valid email address is required', 400);
  }
  const password = req.body.password;
  if (typeof password !== 'string' || password.length < 10 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new AppError('Password must be at least 10 characters and no more than 72 bytes', 400);
  }
  const name = cleanString(req.body.name, { label: 'name', min: 2, max: 120, required: true });

  const exists = await User.exists({ email });
  if (exists) {
    throw new AppError('An account with this email already exists', 409);
  }

  let departmentId = null;
  if (req.body.departmentId) {
    departmentId = assertObjectId(req.body.departmentId, 'departmentId');
    const dept = await Department.findOne({ _id: departmentId, hospital: hospitalId });
    if (!dept) {
      throw new AppError('Department not found in this hospital', 400);
    }
  }

  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'doctor',
    status: 'active',
    hospital: hospitalId,
    sessionVersion: 0,
  });

  try {
    const profile = await DoctorProfile.create({
      user: user._id,
      hospital: hospitalId,
      department: departmentId,
      licenseNumber: cleanString(req.body.licenseNumber, { label: 'licenseNumber', min: 3, max: 80, required: true }).toUpperCase(),
      specialty: cleanString(req.body.specialty, { label: 'specialty', min: 2, max: 120, required: true }),
      qualifications: Array.isArray(req.body.qualifications) ? req.body.qualifications.map((q) => String(q).trim()).filter(Boolean) : [],
      experience: req.body.experience !== undefined ? Number(req.body.experience) : 0,
      fee: req.body.fee !== undefined ? Number(req.body.fee) : 500,
      phone: cleanString(req.body.phone, { label: 'phone', max: 32 }),
      bio: cleanString(req.body.bio, { label: 'bio', max: 1000 }),
      verificationStatus: 'verified',
      status: 'active',
      ...(req.body.availability ? { availability: req.body.availability } : {}),
    });

    await profile.populate('user', 'name email status');
    await profile.populate('department', 'name floor');
    await recordAudit({
      req,
      action: 'doctor.create',
      resourceType: 'DoctorProfile',
      resourceId: profile._id,
      hospital: hospitalId,
      metadata: { specialty: profile.specialty, licenseNumber: profile.licenseNumber },
    });

    res.status(201).json({ success: true, doctor: formatDoctor(profile) });
  } catch (err) {
    await User.deleteOne({ _id: user._id }).catch(() => {});
    throw err;
  }
});

export const updateDoctorProfile = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.doctorId, 'doctorId');
  const profile = await DoctorProfile.findOne({ $or: [{ _id: id }, { user: id }] });
  if (!profile) throw new AppError('Doctor not found', 404);

  const isSelf = req.authUser.role === 'doctor' && profile.user.toString() === req.authUser._id.toString();
  const isHospitalAdmin =
    req.authUser.role === 'hospital_admin' &&
    profile.hospital.toString() === req.authUser.hospital?.toString();
  const isSuper = req.authUser.role === 'super_admin';

  if (!isSelf && !isHospitalAdmin && !isSuper) {
    throw new AppError('You are not authorized to update this doctor profile', 403);
  }

  const allowedKeys = isSelf
    ? ['specialty', 'qualifications', 'experience', 'fee', 'phone', 'bio']
    : ['specialty', 'qualifications', 'experience', 'fee', 'phone', 'bio', 'departmentId', 'verificationStatus'];
  validateObjectKeys(req.body, allowedKeys, 'Doctor update');

  if (req.body.specialty !== undefined) {
    profile.specialty = cleanString(req.body.specialty, { label: 'specialty', min: 2, max: 120, required: true });
  }
  if (req.body.qualifications !== undefined) {
    if (!Array.isArray(req.body.qualifications)) throw new AppError('qualifications must be an array', 400);
    profile.qualifications = req.body.qualifications.map((q) => String(q).trim()).filter(Boolean).slice(0, 20);
  }
  if (req.body.experience !== undefined) {
    const exp = Number(req.body.experience);
    if (!Number.isFinite(exp) || exp < 0 || exp > 80) throw new AppError('Invalid experience', 400);
    profile.experience = exp;
  }
  if (req.body.fee !== undefined) {
    const fee = Number(req.body.fee);
    if (!Number.isFinite(fee) || fee < 0 || fee > 100000) throw new AppError('Invalid fee', 400);
    profile.fee = fee;
  }
  if (req.body.phone !== undefined) {
    profile.phone = cleanString(req.body.phone, { label: 'phone', max: 32 });
  }
  if (req.body.bio !== undefined) {
    profile.bio = cleanString(req.body.bio, { label: 'bio', max: 1000 });
  }
  if (req.body.departmentId !== undefined) {
    if (req.body.departmentId === null) {
      profile.department = null;
    } else {
      const deptId = assertObjectId(req.body.departmentId, 'departmentId');
      const dept = await Department.findOne({ _id: deptId, hospital: profile.hospital });
      if (!dept) throw new AppError('Department not found in this hospital', 400);
      profile.department = dept._id;
    }
  }
  if (req.body.verificationStatus !== undefined) {
    if (!['pending', 'verified', 'rejected'].includes(req.body.verificationStatus)) {
      throw new AppError('Invalid verificationStatus', 400);
    }
    profile.verificationStatus = req.body.verificationStatus;
  }

  await profile.save();
  await profile.populate('user', 'name email status');
  await profile.populate('department', 'name floor');
  res.status(200).json({ success: true, doctor: formatDoctor(profile) });
});

export const updateDoctorAvailability = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.doctorId, 'doctorId');
  const profile = await DoctorProfile.findOne({ $or: [{ _id: id }, { user: id }] });
  if (!profile) throw new AppError('Doctor not found', 404);

  const isSelf = req.authUser.role === 'doctor' && profile.user.toString() === req.authUser._id.toString();
  const isHospitalAdmin =
    req.authUser.role === 'hospital_admin' &&
    profile.hospital.toString() === req.authUser.hospital?.toString();
  if (!isSelf && !isHospitalAdmin) {
    throw new AppError('You are not authorized to update this schedule', 403);
  }

  validateObjectKeys(
    req.body,
    ['workingDays', 'startTime', 'endTime', 'slotDuration', 'breakStart', 'breakEnd', 'dailyCapacity', 'unavailableDates', 'blockedSlots'],
    'Availability'
  );

  const current = profile.availability?.toObject?.() || {};
  const next = { ...current };

  if (req.body.workingDays !== undefined) {
    if (!Array.isArray(req.body.workingDays) || req.body.workingDays.some((d) => !WORKING_DAYS.includes(d))) {
      throw new AppError('workingDays contains invalid day codes', 400);
    }
    next.workingDays = [...new Set(req.body.workingDays)];
  }
  if (req.body.startTime !== undefined) {
    if (!isValidTime24(req.body.startTime)) throw new AppError('startTime must be HH:mm', 400);
    next.startTime = req.body.startTime;
  }
  if (req.body.endTime !== undefined) {
    if (!isValidTime24(req.body.endTime)) throw new AppError('endTime must be HH:mm', 400);
    next.endTime = req.body.endTime;
  }
  if (next.startTime && next.endTime && toMinutes(next.startTime) >= toMinutes(next.endTime)) {
    throw new AppError('startTime must be earlier than endTime', 400);
  }
  if (req.body.slotDuration !== undefined) {
    const dur = Number(req.body.slotDuration);
    if (!Number.isInteger(dur) || dur < 5 || dur > 120) throw new AppError('slotDuration must be 5–120 minutes', 400);
    next.slotDuration = dur;
  }
  if (req.body.breakStart !== undefined) {
    if (req.body.breakStart !== '' && !isValidTime24(req.body.breakStart)) throw new AppError('breakStart must be HH:mm', 400);
    next.breakStart = req.body.breakStart || undefined;
  }
  if (req.body.breakEnd !== undefined) {
    if (req.body.breakEnd !== '' && !isValidTime24(req.body.breakEnd)) throw new AppError('breakEnd must be HH:mm', 400);
    next.breakEnd = req.body.breakEnd || undefined;
  }
  if (req.body.dailyCapacity !== undefined) {
    const cap = Number(req.body.dailyCapacity);
    if (!Number.isInteger(cap) || cap < 1 || cap > 200) throw new AppError('dailyCapacity must be 1–200', 400);
    next.dailyCapacity = cap;
  }
  if (req.body.unavailableDates !== undefined) {
    if (!Array.isArray(req.body.unavailableDates) || req.body.unavailableDates.some((d) => !isValidIsoDate(d))) {
      throw new AppError('unavailableDates must contain valid YYYY-MM-DD dates', 400);
    }
    next.unavailableDates = [...new Set(req.body.unavailableDates)].slice(0, 120);
  }
  if (req.body.blockedSlots !== undefined) {
    if (
      !Array.isArray(req.body.blockedSlots) ||
      req.body.blockedSlots.some((s) => typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}\|([01]\d|2[0-3]):[0-5]\d$/.test(s))
    ) {
      throw new AppError('blockedSlots must use YYYY-MM-DD|HH:mm format', 400);
    }
    next.blockedSlots = [...new Set(req.body.blockedSlots)].slice(0, 500);
  }

  profile.availability = next;
  await profile.save();
  res.status(200).json({ success: true, availability: profile.availability });
});

export const updateDoctorStatus = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.doctorId, 'doctorId');
  validateObjectKeys(req.body, ['status'], 'Doctor status');
  if (!['active', 'inactive'].includes(req.body.status)) {
    throw new AppError('Status must be active or inactive', 400);
  }

  const profile = await DoctorProfile.findOne({ $or: [{ _id: id }, { user: id }] });
  if (!profile) throw new AppError('Doctor not found', 404);
  if (
    req.authUser.role !== 'super_admin' &&
    profile.hospital.toString() !== req.authUser.hospital?.toString()
  ) {
    throw new AppError('You are not authorized to update this doctor', 403);
  }

  profile.status = req.body.status;
  await profile.save();
  await User.updateOne(
    { _id: profile.user },
    { status: req.body.status, ...(req.body.status === 'inactive' ? { $inc: { sessionVersion: 1 } } : {}) }
  );

  await recordAudit({
    req,
    action: 'doctor.status.update',
    resourceType: 'DoctorProfile',
    resourceId: profile._id,
    hospital: profile.hospital,
    metadata: { status: req.body.status },
  });

  res.status(200).json({ success: true, status: profile.status });
});
