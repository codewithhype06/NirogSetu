import { AppError } from '../middleware/errorHandler.js';
import { Department } from '../models/Department.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { Hospital } from '../models/Hospital.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { User } from '../models/User.js';
import { recordAudit } from '../services/auditService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertObjectId,
  buildPaginatedResponse,
  cleanString,
  escapeRegex,
  parsePagination,
  parseSafeSort,
  validateObjectKeys,
} from '../utils/validation.js';

function slugify(name) {
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

export const listHospitals = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const sort = parseSafeSort(req.query.sort, ['name', 'createdAt', 'status'], { name: 1 });
  const filter = {};

  if (!req.authUser || req.authUser.role !== 'super_admin') {
    filter.status = 'active';
  } else if (req.query.status && ['active', 'inactive', 'suspended'].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search).slice(0, 80)), 'i');
    filter.$or = [{ name: rx }, { code: rx }, { 'address.city': rx }];
  }

  const projection =
    req.authUser && req.authUser.role === 'super_admin'
      ? undefined
      : 'name slug code address.city address.state contactPhone beds settings.defaultSlotMinutes settings.allowOnlineBooking status';

  const [items, total] = await Promise.all([
    Hospital.find(filter).select(projection).sort(sort).skip(skip).limit(limit),
    Hospital.countDocuments(filter),
  ]);

  res.status(200).json({ success: true, ...buildPaginatedResponse(items, total, { page, limit }) });
});

export const getHospitalById = asyncHandler(async (req, res) => {
  const hospitalId = assertObjectId(req.params.hospitalId, 'hospitalId');
  const hospital = await Hospital.findById(hospitalId);
  if (!hospital) {
    throw new AppError('Hospital not found', 404);
  }

  const isSuper = req.authUser?.role === 'super_admin';
  const isSameTenant =
    req.authUser?.hospital && req.authUser.hospital.toString() === hospitalId;
  if (hospital.status !== 'active' && !isSuper && !isSameTenant) {
    throw new AppError('Hospital not found', 404);
  }

  const [doctorsCount, departmentsCount, labStaffCount, patientsCount] = await Promise.all([
    DoctorProfile.countDocuments({ hospital: hospital._id, status: 'active' }),
    Department.countDocuments({ hospital: hospital._id, status: 'active' }),
    User.countDocuments({ hospital: hospital._id, role: 'lab', status: 'active' }),
    PatientProfile.countDocuments({ hospital: hospital._id }),
  ]);

  res.status(200).json({
    success: true,
    hospital: {
      ...hospital.toJSON(),
      stats: { doctorsCount, departmentsCount, labStaffCount, patientsCount },
    },
  });
});

export const createHospital = asyncHandler(async (req, res) => {
  validateObjectKeys(
    req.body,
    ['name', 'slug', 'code', 'contactEmail', 'contactPhone', 'beds', 'address', 'settings'],
    'Hospital'
  );
  const name = cleanString(req.body.name, { label: 'name', min: 2, max: 160, required: true });
  const slug = req.body.slug ? slugify(req.body.slug) : slugify(name);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new AppError('Invalid hospital slug', 400);
  }

  if (req.body.address !== undefined) {
    validateObjectKeys(
      req.body.address,
      ['line1', 'line2', 'city', 'state', 'postalCode', 'country'],
      'Address'
    );
  }
  if (req.body.settings !== undefined) {
    validateObjectKeys(
      req.body.settings,
      ['defaultSlotMinutes', 'allowOnlineBooking', 'maxDailyAppointmentsPerDoctor'],
      'Hospital settings'
    );
  }

  const hospital = await Hospital.create({
    name,
    slug,
    code: req.body.code ? cleanString(req.body.code, { label: 'code', min: 2, max: 40 }).toUpperCase() : undefined,
    contactEmail: req.body.contactEmail ? cleanString(req.body.contactEmail, { label: 'contactEmail', max: 254 }).toLowerCase() : undefined,
    contactPhone: cleanString(req.body.contactPhone, { label: 'contactPhone', max: 32 }),
    beds: req.body.beds !== undefined ? Number(req.body.beds) : 0,
    address: req.body.address,
    settings: req.body.settings,
    status: 'active',
  });

  await recordAudit({
    req,
    action: 'hospital.create',
    resourceType: 'Hospital',
    resourceId: hospital._id,
    hospital: hospital._id,
    metadata: { name: hospital.name, slug: hospital.slug },
  });

  res.status(201).json({ success: true, hospital });
});

export const updateHospital = asyncHandler(async (req, res) => {
  const hospitalId = assertObjectId(req.params.hospitalId, 'hospitalId');
  const isSuper = req.authUser.role === 'super_admin';
  const isOwnAdmin =
    req.authUser.role === 'hospital_admin' &&
    req.authUser.hospital?.toString() === hospitalId;

  if (!isSuper && !isOwnAdmin) {
    throw new AppError('You are not authorized to update this hospital', 403);
  }

  const allowedKeys = isSuper
    ? ['name', 'code', 'contactEmail', 'contactPhone', 'beds', 'address', 'settings']
    : ['contactEmail', 'contactPhone', 'beds', 'address', 'settings'];
  validateObjectKeys(req.body, allowedKeys, 'Hospital update');

  const hospital = await Hospital.findById(hospitalId);
  if (!hospital) {
    throw new AppError('Hospital not found', 404);
  }

  if (req.body.name !== undefined) {
    hospital.name = cleanString(req.body.name, { label: 'name', min: 2, max: 160, required: true });
  }
  if (req.body.code !== undefined) {
    hospital.code = cleanString(req.body.code, { label: 'code', min: 2, max: 40 }).toUpperCase();
  }
  if (req.body.contactEmail !== undefined) {
    hospital.contactEmail = cleanString(req.body.contactEmail, { label: 'contactEmail', max: 254 }).toLowerCase();
  }
  if (req.body.contactPhone !== undefined) {
    hospital.contactPhone = cleanString(req.body.contactPhone, { label: 'contactPhone', max: 32 });
  }
  if (req.body.beds !== undefined) {
    const beds = Number(req.body.beds);
    if (!Number.isFinite(beds) || beds < 0 || beds > 50000) {
      throw new AppError('beds must be a number between 0 and 50000', 400);
    }
    hospital.beds = beds;
  }
  if (req.body.address !== undefined) {
    validateObjectKeys(
      req.body.address,
      ['line1', 'line2', 'city', 'state', 'postalCode', 'country'],
      'Address'
    );
    hospital.address = { ...hospital.address?.toObject?.(), ...req.body.address };
  }
  if (req.body.settings !== undefined) {
    validateObjectKeys(
      req.body.settings,
      ['defaultSlotMinutes', 'allowOnlineBooking', 'maxDailyAppointmentsPerDoctor'],
      'Hospital settings'
    );
    hospital.settings = { ...hospital.settings?.toObject?.(), ...req.body.settings };
  }

  await hospital.save();
  await recordAudit({
    req,
    action: 'hospital.update',
    resourceType: 'Hospital',
    resourceId: hospital._id,
    hospital: hospital._id,
    metadata: { updatedFields: Object.keys(req.body) },
  });

  res.status(200).json({ success: true, hospital });
});

export const updateHospitalStatus = asyncHandler(async (req, res) => {
  const hospitalId = assertObjectId(req.params.hospitalId, 'hospitalId');
  validateObjectKeys(req.body, ['status'], 'Hospital status');
  const { status } = req.body;
  if (!['active', 'inactive', 'suspended'].includes(status)) {
    throw new AppError('Invalid hospital status', 400);
  }

  const hospital = await Hospital.findByIdAndUpdate(
    hospitalId,
    { status },
    { returnDocument: 'after', runValidators: true }
  );
  if (!hospital) {
    throw new AppError('Hospital not found', 404);
  }

  await recordAudit({
    req,
    action: 'hospital.status.update',
    resourceType: 'Hospital',
    resourceId: hospital._id,
    hospital: hospital._id,
    metadata: { status },
  });

  res.status(200).json({ success: true, hospital });
});

export const listDepartments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.params.hospitalId) {
    filter.hospital = assertObjectId(req.params.hospitalId, 'hospitalId');
  } else if (req.query.hospitalId) {
    filter.hospital = assertObjectId(req.query.hospitalId, 'hospitalId');
  } else if (req.authUser?.hospital && req.authUser.role !== 'super_admin') {
    filter.hospital = req.authUser.hospital;
  }

  if (!req.authUser || !['hospital_admin', 'super_admin'].includes(req.authUser.role)) {
    filter.status = 'active';
  } else if (req.query.status && ['active', 'inactive'].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const departments = await Department.find(filter).populate('hospital', 'name code').sort({ name: 1 });
  const counts = await DoctorProfile.aggregate([
    { $match: { status: 'active', department: { $ne: null } } },
    { $group: { _id: '$department', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

  const items = departments.map((d) => ({
    ...d.toJSON(),
    doctorsCount: countMap.get(d._id.toString()) || 0,
  }));

  res.status(200).json({ success: true, items });
});

export const createDepartment = asyncHandler(async (req, res) => {
  validateObjectKeys(req.body, ['name', 'head', 'floor', 'description', 'hospitalId'], 'Department');
  const hospitalId =
    req.authUser.role === 'super_admin'
      ? assertObjectId(req.params.hospitalId || req.body.hospitalId, 'hospitalId')
      : req.authUser.hospital?.toString();

  if (!hospitalId) {
    throw new AppError('Hospital scope is required', 403);
  }
  if (req.params.hospitalId && req.authUser.role !== 'super_admin' && req.params.hospitalId !== hospitalId) {
    throw new AppError('Cannot create department in another hospital', 403);
  }

  const hospitalExists = await Hospital.exists({ _id: hospitalId });
  if (!hospitalExists) {
    throw new AppError('Hospital not found', 404);
  }

  const department = await Department.create({
    hospital: hospitalId,
    name: cleanString(req.body.name, { label: 'name', min: 2, max: 120, required: true }),
    head: cleanString(req.body.head, { label: 'head', max: 120 }),
    floor: cleanString(req.body.floor, { label: 'floor', max: 60 }),
    description: cleanString(req.body.description, { label: 'description', max: 500 }),
    status: 'active',
  });

  await recordAudit({
    req,
    action: 'department.create',
    resourceType: 'Department',
    resourceId: department._id,
    hospital: hospitalId,
    metadata: { name: department.name },
  });

  res.status(201).json({ success: true, department });
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const deptId = assertObjectId(req.params.id, 'departmentId');
  validateObjectKeys(req.body, ['name', 'head', 'floor', 'description'], 'Department update');

  const department = await Department.findById(deptId);
  if (!department) throw new AppError('Department not found', 404);
  if (
    req.authUser.role !== 'super_admin' &&
    department.hospital.toString() !== req.authUser.hospital?.toString()
  ) {
    throw new AppError('You are not authorized to update this department', 403);
  }

  if (req.body.name !== undefined) {
    department.name = cleanString(req.body.name, { label: 'name', min: 2, max: 120, required: true });
  }
  if (req.body.head !== undefined) {
    department.head = cleanString(req.body.head, { label: 'head', max: 120 });
  }
  if (req.body.floor !== undefined) {
    department.floor = cleanString(req.body.floor, { label: 'floor', max: 60 });
  }
  if (req.body.description !== undefined) {
    department.description = cleanString(req.body.description, { label: 'description', max: 500 });
  }

  await department.save();
  res.status(200).json({ success: true, department });
});

export const updateDepartmentStatus = asyncHandler(async (req, res) => {
  const deptId = assertObjectId(req.params.id, 'departmentId');
  validateObjectKeys(req.body, ['status'], 'Department status');
  if (!['active', 'inactive'].includes(req.body.status)) {
    throw new AppError('Status must be active or inactive', 400);
  }

  const department = await Department.findById(deptId);
  if (!department) throw new AppError('Department not found', 404);
  if (
    req.authUser.role !== 'super_admin' &&
    department.hospital.toString() !== req.authUser.hospital?.toString()
  ) {
    throw new AppError('You are not authorized to update this department', 403);
  }

  department.status = req.body.status;
  await department.save();
  res.status(200).json({ success: true, department });
});
