import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { AppError } from '../middleware/errorHandler.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { LabOrder } from '../models/LabOrder.js';
import { LabTestCatalog } from '../models/LabTestCatalog.js';
import { User } from '../models/User.js';
import { recordAudit } from '../services/auditService.js';
import { createNotification } from '../services/notificationService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertObjectId,
  buildPaginatedResponse,
  cleanString,
  escapeRegex,
  parsePagination,
  todayIsoDate,
  validateObjectKeys,
} from '../utils/validation.js';

const ALLOWED_LAB_ORDER_TRANSITIONS = Object.freeze({
  requested: ['sample_collected', 'cancelled'],
  sample_collected: ['in_processing', 'cancelled'],
  in_processing: ['verified', 'report_uploaded'],
  verified: ['report_uploaded'],
  report_uploaded: [],
  cancelled: [],
});

function makeCode(prefix) {
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export const listLabCatalog = asyncHandler(async (req, res) => {
  const filter = { status: 'active' };
  if (req.authUser?.hospital && req.authUser.role !== 'super_admin') {
    filter.hospital = req.authUser.hospital;
  } else if (req.query.hospitalId) {
    filter.hospital = assertObjectId(req.query.hospitalId, 'hospitalId');
  }
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search).slice(0, 80)), 'i');
    filter.$or = [{ name: rx }, { category: rx }, { code: rx }];
  }
  const items = await LabTestCatalog.find(filter).sort({ category: 1, name: 1 });
  res.status(200).json({ success: true, items });
});

export const createLabCatalogItem = asyncHandler(async (req, res) => {
  validateObjectKeys(
    req.body,
    ['code', 'name', 'category', 'price', 'turnaround', 'fastingRequired', 'hospitalId'],
    'Lab catalog item'
  );
  const hospitalId =
    req.authUser.role === 'super_admin'
      ? assertObjectId(req.body.hospitalId, 'hospitalId')
      : req.authUser.hospital?.toString();
  if (!hospitalId) throw new AppError('Hospital scope is required', 403);

  const item = await LabTestCatalog.create({
    hospital: hospitalId,
    code: cleanString(req.body.code, { label: 'code', min: 2, max: 40, required: true }).toUpperCase(),
    name: cleanString(req.body.name, { label: 'name', min: 2, max: 160, required: true }),
    category: cleanString(req.body.category, { label: 'category', min: 2, max: 80, required: true }),
    price: req.body.price !== undefined ? Math.max(0, Number(req.body.price)) : 0,
    turnaround: cleanString(req.body.turnaround, { label: 'turnaround', max: 60 }) || '24 hrs',
    fastingRequired: Boolean(req.body.fastingRequired),
    status: 'active',
  });
  res.status(201).json({ success: true, item });
});

export const listLabOrders = asyncHandler(async (req, res) => {
  const user = req.authUser;
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};

  if (user.role === 'patient') {
    filter.patient = user._id;
  } else if (user.role === 'doctor') {
    filter.doctor = user._id;
  } else if (user.role === 'lab' || user.role === 'hospital_admin') {
    filter.hospital = user.hospital;
  } else if (user.role === 'super_admin') {
    if (req.query.hospitalId) filter.hospital = assertObjectId(req.query.hospitalId, 'hospitalId');
  } else {
    throw new AppError('Unauthorized to access lab orders', 403);
  }

  if (req.query.status && Object.keys(ALLOWED_LAB_ORDER_TRANSITIONS).includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const [items, total] = await Promise.all([
    LabOrder.find(filter)
      .populate('patient', 'name email')
      .populate('doctor', 'name email')
      .sort({ requestDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    LabOrder.countDocuments(filter),
  ]);

  res.status(200).json({ success: true, ...buildPaginatedResponse(items, total, { page, limit }) });
});

export const createLabOrders = asyncHandler(async (req, res) => {
  validateObjectKeys(
    req.body,
    ['patientId', 'consultationId', 'tests', 'priority', 'instructions'],
    'Lab request'
  );
  const patientId = assertObjectId(req.body.patientId, 'patientId');
  const patient = await User.findOne({ _id: patientId, role: 'patient' });
  if (!patient) throw new AppError('Patient not found', 404);

  if (!Array.isArray(req.body.tests) || req.body.tests.length === 0 || req.body.tests.length > 20) {
    throw new AppError('Provide between 1 and 20 tests', 400);
  }

  const doctorProfile = await DoctorProfile.findOne({ user: req.authUser._id });
  if (!doctorProfile) throw new AppError('Doctor profile not found', 404);

  const priority = req.body.priority === 'urgent' ? 'urgent' : 'routine';
  const instructions = cleanString(req.body.instructions, { label: 'instructions', max: 1000 }) || '';
  const consultationId = req.body.consultationId
    ? assertObjectId(req.body.consultationId, 'consultationId')
    : null;

  const created = [];
  for (const rawTest of req.body.tests) {
    let testName;
    let category = '';
    let catalogId = null;

    if (typeof rawTest === 'string') {
      testName = cleanString(rawTest, { label: 'test name', min: 2, max: 160, required: true });
    } else if (rawTest && typeof rawTest === 'object') {
      if (rawTest.catalogId) {
        const cat = await LabTestCatalog.findOne({
          _id: assertObjectId(rawTest.catalogId, 'catalogId'),
          hospital: doctorProfile.hospital,
        });
        if (cat) {
          catalogId = cat._id;
          testName = cat.name;
          category = cat.category;
        }
      }
      if (!testName) {
        testName = cleanString(rawTest.name, { label: 'test name', min: 2, max: 160, required: true });
        category = cleanString(rawTest.category, { label: 'category', max: 80 }) || '';
      }
    } else {
      throw new AppError('Invalid test entry', 400);
    }

    const order = await LabOrder.create({
      orderCode: makeCode('LAB'),
      hospital: doctorProfile.hospital,
      patient: patient._id,
      doctor: req.authUser._id,
      consultation: consultationId,
      testCatalog: catalogId,
      testName,
      category,
      requestDate: todayIsoDate(),
      priority,
      status: 'requested',
      instructions,
      statusHistory: [{ status: 'requested', updatedBy: req.authUser._id, note: 'Test requested by doctor' }],
    });
    await order.populate('patient', 'name email');
    await order.populate('doctor', 'name email');
    created.push(order);
  }

  await createNotification({
    io: req.app.get('io'),
    recipient: patient._id,
    hospital: doctorProfile.hospital,
    type: 'report',
    title: `${created.length} Lab Test(s) Ordered`,
    message: `${req.authUser.name} ordered diagnostic tests: ${created.map((o) => o.testName).join(', ')}.`,
  });

  await recordAudit({
    req,
    action: 'lab.order.create',
    resourceType: 'LabOrder',
    resourceId: created[0]._id,
    hospital: doctorProfile.hospital,
    metadata: { count: created.length, priority },
  });

  res.status(201).json({ success: true, items: created });
});

export const updateLabOrderStatus = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'labOrderId');
  validateObjectKeys(req.body, ['status', 'note', 'sampleId'], 'Lab order update');
  const nextStatus = req.body.status;
  if (!Object.keys(ALLOWED_LAB_ORDER_TRANSITIONS).includes(nextStatus)) {
    throw new AppError('Invalid lab order status', 400);
  }

  const order = await LabOrder.findById(id);
  if (!order) throw new AppError('Lab order not found', 404);

  if (
    req.authUser.role !== 'super_admin' &&
    order.hospital.toString() !== req.authUser.hospital?.toString()
  ) {
    throw new AppError('You are not authorized to update lab orders for another hospital', 403);
  }

  const allowed = ALLOWED_LAB_ORDER_TRANSITIONS[order.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new AppError(`Cannot transition lab order from ${order.status} to ${nextStatus}`, 409);
  }

  order.status = nextStatus;
  order.processedBy = req.authUser._id;
  if (nextStatus === 'sample_collected' && !order.sampleId) {
    order.sampleId =
      cleanString(req.body.sampleId, { label: 'sampleId', max: 40 }) || makeCode('SMP');
    order.sampleCollectedAt = new Date();
  }
  order.statusHistory.push({
    status: nextStatus,
    updatedBy: req.authUser._id,
    note: cleanString(req.body.note, { label: 'note', max: 300 }) || `Updated to ${nextStatus}`,
  });

  await order.save();
  await order.populate('patient', 'name email');
  await order.populate('doctor', 'name email');
  res.status(200).json({ success: true, order });
});

// --- Lab Staff Provisioning (Hospital Admin) ---
export const listLabStaff = asyncHandler(async (req, res) => {
  const filter = { role: 'lab' };
  if (req.authUser.role !== 'super_admin') {
    filter.hospital = req.authUser.hospital;
  } else if (req.query.hospitalId) {
    filter.hospital = assertObjectId(req.query.hospitalId, 'hospitalId');
  }
  const items = await User.find(filter).sort({ createdAt: -1 });
  res.status(200).json({ success: true, items });
});

export const createLabStaff = asyncHandler(async (req, res) => {
  validateObjectKeys(req.body, ['name', 'email', 'password', 'hospitalId'], 'Lab staff');
  const hospitalId =
    req.authUser.role === 'super_admin'
      ? assertObjectId(req.body.hospitalId, 'hospitalId')
      : req.authUser.hospital?.toString();
  if (!hospitalId) throw new AppError('Hospital scope is required', 403);

  const email = cleanString(req.body.email, { label: 'email', min: 5, max: 254, required: true }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError('Valid email required', 400);
  if (typeof req.body.password !== 'string' || req.body.password.length < 10 || Buffer.byteLength(req.body.password, 'utf8') > 72) {
    throw new AppError('Password must be 10–72 characters', 400);
  }
  const exists = await User.exists({ email });
  if (exists) throw new AppError('An account with this email already exists', 409);

  const user = await User.create({
    name: cleanString(req.body.name, { label: 'name', min: 2, max: 120, required: true }),
    email,
    passwordHash: await bcrypt.hash(req.body.password, 12),
    role: 'lab',
    status: 'active',
    hospital: hospitalId,
    sessionVersion: 0,
  });

  await recordAudit({
    req,
    action: 'lab.staff.create',
    resourceType: 'User',
    resourceId: user._id,
    hospital: hospitalId,
  });

  res.status(201).json({ success: true, staff: user });
});

export const updateLabStaffStatus = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'staffId');
  validateObjectKeys(req.body, ['status'], 'Lab staff status');
  if (!['active', 'inactive'].includes(req.body.status)) {
    throw new AppError('Status must be active or inactive', 400);
  }
  const staff = await User.findOne({ _id: id, role: 'lab' });
  if (!staff) throw new AppError('Lab staff member not found', 404);
  if (
    req.authUser.role !== 'super_admin' &&
    staff.hospital?.toString() !== req.authUser.hospital?.toString()
  ) {
    throw new AppError('Not authorized for this hospital', 403);
  }
  staff.status = req.body.status;
  if (req.body.status === 'inactive') {
    await User.updateOne({ _id: staff._id }, { status: 'inactive', $inc: { sessionVersion: 1 } });
  } else {
    await staff.save();
  }
  res.status(200).json({ success: true, status: req.body.status });
});
