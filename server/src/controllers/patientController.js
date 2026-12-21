import { AppError } from '../middleware/errorHandler.js';
import { Appointment } from '../models/Appointment.js';
import { Consultation } from '../models/Consultation.js';
import { HealthDocument } from '../models/HealthDocument.js';
import { LabReport } from '../models/LabReport.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { Prescription } from '../models/Prescription.js';
import { User } from '../models/User.js';
import { recordAudit } from '../services/auditService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { savePrivateUploadedFile, streamPrivateFile } from '../utils/upload.js';
import {
  assertObjectId,
  buildPaginatedResponse,
  cleanString,
  escapeRegex,
  isValidIsoDate,
  parsePagination,
  todayIsoDate,
  validateObjectKeys,
} from '../utils/validation.js';

function formatPatient(userDoc, profileDoc) {
  return {
    id: userDoc._id.toString(),
    userId: userDoc._id.toString(),
    profileId: profileDoc?._id?.toString() || null,
    name: userDoc.name,
    email: userDoc.email,
    status: userDoc.status,
    hospital: profileDoc?.hospital?.toString() || userDoc.hospital?.toString() || null,
    dateOfBirth: profileDoc?.dateOfBirth || null,
    gender: profileDoc?.gender || null,
    bloodGroup: profileDoc?.bloodGroup || null,
    phone: profileDoc?.phone || '',
    emergencyContactName: profileDoc?.emergencyContactName || '',
    emergencyContactPhone: profileDoc?.emergencyContactPhone || '',
    allergies: profileDoc?.allergies || [],
    chronicConditions: profileDoc?.chronicConditions || [],
    medicalHistoryNotes: profileDoc?.medicalHistoryNotes || '',
    address: profileDoc?.address || {},
    familyMembers: profileDoc?.familyMembers || [],
    createdAt: userDoc.createdAt,
  };
}

async function resolvePatientAccess(req, targetId) {
  const user = req.authUser;
  const profileById = await PatientProfile.findById(targetId).populate('user', 'name email role status hospital createdAt');
  const patientUser = profileById?.user || (await User.findOne({ _id: targetId, role: 'patient' }));
  if (!patientUser) {
    throw new AppError('Patient not found', 404);
  }
  const profile =
    profileById || (await PatientProfile.findOne({ user: patientUser._id }));

  if (user.role === 'patient') {
    if (patientUser._id.toString() !== user._id.toString()) {
      throw new AppError('You are not authorized to access this patient record', 403);
    }
    return { patientUser, profile };
  }

  if (['doctor', 'lab', 'hospital_admin'].includes(user.role)) {
    if (!user.hospital) {
      throw new AppError('Hospital access is not assigned to this account', 403);
    }
    const sameHospitalProfile =
      profile?.hospital?.toString() === user.hospital.toString();
    const hasHospitalVisit = await Appointment.exists({
      patient: patientUser._id,
      hospital: user.hospital,
    });
    if (!sameHospitalProfile && !hasHospitalVisit) {
      throw new AppError('Patient does not belong to your hospital scope', 403);
    }
    return { patientUser, profile };
  }

  if (user.role === 'super_admin') {
    await recordAudit({
      req,
      action: 'patient.record.view',
      resourceType: 'User',
      resourceId: patientUser._id,
      hospital: profile?.hospital || null,
    });
    return { patientUser, profile };
  }

  throw new AppError('You are not authorized to access this patient record', 403);
}

export const listPatients = asyncHandler(async (req, res) => {
  const user = req.authUser;
  const { page, limit, skip } = parsePagination(req.query);

  if (user.role === 'patient') {
    throw new AppError('Patients cannot list other patients', 403);
  }

  const userFilter = { role: 'patient' };
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search).slice(0, 80)), 'i');
    userFilter.$or = [{ name: rx }, { email: rx }];
  }

  if (user.role !== 'super_admin') {
    if (!user.hospital) {
      throw new AppError('Hospital access is not assigned to this account', 403);
    }
    const [profilePatientIds, aptPatientIds] = await Promise.all([
      PatientProfile.distinct('user', { hospital: user.hospital }),
      Appointment.distinct('patient', { hospital: user.hospital }),
    ]);
    const allowedIds = [...new Set([...profilePatientIds, ...aptPatientIds].map((id) => id.toString()))];
    userFilter._id = { $in: allowedIds };
  }

  const [users, total] = await Promise.all([
    User.find(userFilter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(userFilter),
  ]);
  const profiles = await PatientProfile.find({ user: { $in: users.map((u) => u._id) } });
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));
  const items = users.map((u) => formatPatient(u, profileMap.get(u._id.toString())));

  res.status(200).json({ success: true, ...buildPaginatedResponse(items, total, { page, limit }) });
});

export const getMyPatientProfile = asyncHandler(async (req, res) => {
  let profile = await PatientProfile.findOne({ user: req.authUser._id });
  if (!profile) {
    profile = await PatientProfile.create({ user: req.authUser._id });
  }
  res.status(200).json({ success: true, patient: formatPatient(req.authUser, profile) });
});

export const getPatientById = asyncHandler(async (req, res) => {
  const targetId = assertObjectId(req.params.patientId, 'patientId');
  const { patientUser, profile } = await resolvePatientAccess(req, targetId);
  res.status(200).json({ success: true, patient: formatPatient(patientUser, profile) });
});

async function applyPatientUpdates(patientUser, profile, body, { allowMedicalHistory = false } = {}) {
  const allowed = [
    'name',
    'dateOfBirth',
    'gender',
    'bloodGroup',
    'phone',
    'emergencyContactName',
    'emergencyContactPhone',
    'allergies',
    'chronicConditions',
    'address',
  ];
  if (allowMedicalHistory) allowed.push('medicalHistoryNotes');
  validateObjectKeys(body, allowed, 'Patient profile update');

  if (body.name !== undefined) {
    patientUser.name = cleanString(body.name, { label: 'name', min: 2, max: 120, required: true });
    await patientUser.save();
  }
  if (body.dateOfBirth !== undefined) {
    if (body.dateOfBirth === null || body.dateOfBirth === '') {
      profile.dateOfBirth = undefined;
    } else if (typeof body.dateOfBirth !== 'string' || Number.isNaN(Date.parse(body.dateOfBirth))) {
      throw new AppError('Invalid dateOfBirth', 400);
    } else {
      profile.dateOfBirth = new Date(body.dateOfBirth);
    }
  }
  if (body.gender !== undefined) {
    if (!['female', 'male', 'non_binary', 'other', 'prefer_not_to_say'].includes(body.gender)) {
      throw new AppError('Invalid gender value', 400);
    }
    profile.gender = body.gender;
  }
  if (body.bloodGroup !== undefined) {
    if (body.bloodGroup && !['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].includes(body.bloodGroup)) {
      throw new AppError('Invalid bloodGroup', 400);
    }
    profile.bloodGroup = body.bloodGroup || undefined;
  }
  if (body.phone !== undefined) {
    profile.phone = cleanString(body.phone, { label: 'phone', max: 32 });
  }
  if (body.emergencyContactName !== undefined) {
    profile.emergencyContactName = cleanString(body.emergencyContactName, { label: 'emergencyContactName', max: 120 });
  }
  if (body.emergencyContactPhone !== undefined) {
    profile.emergencyContactPhone = cleanString(body.emergencyContactPhone, { label: 'emergencyContactPhone', max: 32 });
  }
  if (body.allergies !== undefined) {
    if (!Array.isArray(body.allergies)) throw new AppError('allergies must be an array', 400);
    profile.allergies = body.allergies.map((a) => String(a).trim()).filter(Boolean).slice(0, 30);
  }
  if (body.chronicConditions !== undefined) {
    if (!Array.isArray(body.chronicConditions)) throw new AppError('chronicConditions must be an array', 400);
    profile.chronicConditions = body.chronicConditions.map((c) => String(c).trim()).filter(Boolean).slice(0, 30);
  }
  if (allowMedicalHistory && body.medicalHistoryNotes !== undefined) {
    profile.medicalHistoryNotes = cleanString(body.medicalHistoryNotes, { label: 'medicalHistoryNotes', max: 2000 });
  }
  if (body.address !== undefined) {
    validateObjectKeys(
      body.address,
      ['line1', 'line2', 'city', 'state', 'postalCode', 'country'],
      'Address'
    );
    profile.address = { ...profile.address?.toObject?.(), ...body.address };
  }
  await profile.save();
}

export const updateMyPatientProfile = asyncHandler(async (req, res) => {
  let profile = await PatientProfile.findOne({ user: req.authUser._id });
  if (!profile) {
    profile = await PatientProfile.create({ user: req.authUser._id });
  }
  await applyPatientUpdates(req.authUser, profile, req.body, { allowMedicalHistory: true });
  res.status(200).json({ success: true, patient: formatPatient(req.authUser, profile) });
});

export const updatePatientById = asyncHandler(async (req, res) => {
  const targetId = assertObjectId(req.params.patientId, 'patientId');
  const { patientUser, profile } = await resolvePatientAccess(req, targetId);
  if (!['patient', 'hospital_admin', 'doctor'].includes(req.authUser.role)) {
    throw new AppError('You are not authorized to modify this patient record', 403);
  }
  const ensuredProfile = profile || (await PatientProfile.create({ user: patientUser._id }));
  await applyPatientUpdates(patientUser, ensuredProfile, req.body, {
    allowMedicalHistory: req.authUser.role === 'doctor' || req.authUser.role === 'patient',
  });
  res.status(200).json({ success: true, patient: formatPatient(patientUser, ensuredProfile) });
});

export const updatePatientStatus = asyncHandler(async (req, res) => {
  const targetId = assertObjectId(req.params.patientId, 'patientId');
  validateObjectKeys(req.body, ['status'], 'Patient status');
  if (!['active', 'inactive', 'locked'].includes(req.body.status)) {
    throw new AppError('Invalid status value', 400);
  }
  const { patientUser } = await resolvePatientAccess(req, targetId);
  patientUser.status = req.body.status;
  await patientUser.save();
  if (req.body.status !== 'active') {
    await User.updateOne({ _id: patientUser._id }, { $inc: { sessionVersion: 1 } });
  }
  await recordAudit({
    req,
    action: 'patient.status.update',
    resourceType: 'User',
    resourceId: patientUser._id,
    metadata: { status: req.body.status },
  });
  res.status(200).json({ success: true, status: patientUser.status });
});

export const getPatientMedicalHistory = asyncHandler(async (req, res) => {
  const targetId = assertObjectId(req.params.patientId, 'patientId');
  const { patientUser, profile } = await resolvePatientAccess(req, targetId);

  const scope = req.authUser.role === 'patient' || req.authUser.role === 'super_admin'
    ? { patient: patientUser._id }
    : { patient: patientUser._id, hospital: req.authUser.hospital };

  const [appointments, consultations, prescriptions, reports] = await Promise.all([
    Appointment.find(scope).populate('doctor', 'name').sort({ date: -1 }).limit(50),
    Consultation.find(scope).populate('doctor', 'name').sort({ date: -1 }).limit(50),
    Prescription.find(scope).populate('doctor', 'name').sort({ date: -1 }).limit(50),
    LabReport.find(scope).populate('doctor', 'name').sort({ testDate: -1 }).limit(50),
  ]);

  res.status(200).json({
    success: true,
    patient: formatPatient(patientUser, profile),
    appointments,
    consultations,
    prescriptions,
    reports,
  });
});

// --- Family Members ---
export const listFamilyMembers = asyncHandler(async (req, res) => {
  const profile = await PatientProfile.findOne({ user: req.authUser._id });
  res.status(200).json({ success: true, items: profile?.familyMembers || [] });
});

export const addFamilyMember = asyncHandler(async (req, res) => {
  validateObjectKeys(
    req.body,
    ['name', 'relation', 'dateOfBirth', 'gender', 'bloodGroup', 'phone', 'allergies', 'notes'],
    'Family member'
  );
  let profile = await PatientProfile.findOne({ user: req.authUser._id });
  if (!profile) profile = await PatientProfile.create({ user: req.authUser._id });
  if (profile.familyMembers.length >= 20) {
    throw new AppError('Maximum number of family members reached', 400);
  }
  profile.familyMembers.push({
    name: cleanString(req.body.name, { label: 'name', min: 2, max: 120, required: true }),
    relation: cleanString(req.body.relation, { label: 'relation', min: 2, max: 60, required: true }),
    dateOfBirth: req.body.dateOfBirth ? new Date(req.body.dateOfBirth) : undefined,
    gender: req.body.gender,
    bloodGroup: cleanString(req.body.bloodGroup, { label: 'bloodGroup', max: 10 }),
    phone: cleanString(req.body.phone, { label: 'phone', max: 32 }),
    allergies: cleanString(req.body.allergies, { label: 'allergies', max: 300 }),
    notes: cleanString(req.body.notes, { label: 'notes', max: 500 }),
  });
  await profile.save();
  res.status(201).json({
    success: true,
    familyMember: profile.familyMembers[profile.familyMembers.length - 1],
    items: profile.familyMembers,
  });
});

export const deleteFamilyMember = asyncHandler(async (req, res) => {
  const memberId = assertObjectId(req.params.memberId, 'memberId');
  const profile = await PatientProfile.findOne({ user: req.authUser._id });
  if (!profile) throw new AppError('Patient profile not found', 404);
  const member = profile.familyMembers.id(memberId);
  if (!member) throw new AppError('Family member not found', 404);
  member.deleteOne();
  await profile.save();
  res.status(200).json({ success: true, items: profile.familyMembers });
});

// --- Digital Health Locker Documents ---
export const listHealthDocuments = asyncHandler(async (req, res) => {
  const items = await HealthDocument.find({ patient: req.authUser._id }).sort({ date: -1, createdAt: -1 });
  res.status(200).json({ success: true, items });
});

export const uploadHealthDocument = asyncHandler(async (req, res) => {
  const title = cleanString(req.body?.title, { label: 'title', min: 2, max: 160, required: true });
  const category = cleanString(req.body?.category, { label: 'category', max: 100 }) || 'Uploaded Medical Documents';
  const date = req.body?.date && isValidIsoDate(req.body.date) ? req.body.date : todayIsoDate();
  const notes = cleanString(req.body?.notes, { label: 'notes', max: 1000 });
  const fileStorage = req.file ? savePrivateUploadedFile(req.file) : null;

  const doc = await HealthDocument.create({
    patient: req.authUser._id,
    title,
    category,
    date,
    source: 'Patient Upload',
    notes,
    fileStorage,
  });

  res.status(201).json({ success: true, document: doc });
});

export const downloadHealthDocument = asyncHandler(async (req, res) => {
  const docId = assertObjectId(req.params.docId, 'documentId');
  const doc = await HealthDocument.findById(docId).select('+fileStorage.storageKey +fileStorage.sha256');
  if (!doc) throw new AppError('Document not found', 404);
  if (doc.patient.toString() !== req.authUser._id.toString()) {
    throw new AppError('You are not authorized to download this document', 403);
  }
  streamPrivateFile(res, doc.fileStorage);
});
