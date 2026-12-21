import assert from 'node:assert/strict';
import fs from 'node:fs';
import { after, before, test } from 'node:test';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';

const { env } = await import('../src/config/env.js');
const app = (await import('../src/app.js')).default;
const { AuditLog } = await import('../src/models/AuditLog.js');
const { Hospital } = await import('../src/models/Hospital.js');
const { PatientProfile } = await import('../src/models/PatientProfile.js');
const { User } = await import('../src/models/User.js');
const { authTokenConfig } = await import('../src/services/authService.js');
const { createSyntheticPdfBuffer } = await import('../src/utils/upload.js');

const TEST_DB_NAME = 'nirogsetu_test';
let server;
let baseUrl;

function assertIsolatedTestDatabase(uri) {
  const parsed = new URL(uri);
  const databaseName = decodeURIComponent(parsed.pathname.slice(1));
  assert.equal(databaseName, TEST_DB_NAME, `Refusing non-test DB "${databaseName}"`);
  assert.notEqual(databaseName, 'nirogsetu');
}

function makeToken(userId, sessionVersion = 0, expiresIn = '1h') {
  return jwt.sign({ sv: sessionVersion }, env.jwtSecret, {
    algorithm: 'HS256',
    subject: userId.toString(),
    issuer: authTokenConfig.issuer,
    audience: authTokenConfig.audience,
    expiresIn,
  });
}

function nextWeekdayIso(offsetDays = 1) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  // Make sure it's Mon-Fri so default schedule covers it
  while ([0, 6].includes(d.getUTCDay())) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return d.toISOString().slice(0, 10);
}

async function api(path, { method = 'GET', body, token, headers = {} } = {}) {
  const isFormData = body instanceof FormData;
  const res = await fetch(`${baseUrl}/api/v1${path}`, {
    method,
    headers: {
      ...(body === undefined || isFormData ? {} : { 'content-type': 'application/json' }),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body === undefined ? {} : { body: isFormData ? body : JSON.stringify(body) }),
  });
  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  }
  return { res, data };
}

async function createUser({ name, email, role, hospital = null }) {
  const password = 'Synthetic-Test-Password-99!';
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash: await bcrypt.hash(password, 4),
    role,
    status: 'active',
    hospital,
    sessionVersion: 0,
  });
  if (role === 'patient') {
    await PatientProfile.create({ user: user._id, hospital });
  }
  return { user, token: makeToken(user._id), password };
}

before(async () => {
  assertIsolatedTestDatabase(env.testMongoUri);
  await mongoose.connect(env.testMongoUri, { serverSelectionTimeoutMS: 3000 });
  assert.equal(mongoose.connection.name, TEST_DB_NAME);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));

  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
  if (mongoose.connection.readyState !== 0) {
    assert.equal(mongoose.connection.name, TEST_DB_NAME);
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
  fs.rmSync(env.uploadDir, { recursive: true, force: true });
});

test('full Phase 3-5 healthcare domain workflow, tenant isolation, ownership, uploads & audit logs', async () => {
  // 1. Seed Super Admin & create two isolated hospitals via audited endpoints
  const superAdmin = await createUser({
    name: 'Super Admin Test',
    email: 'super@test.invalid',
    role: 'super_admin',
  });

  const h1Res = await api('/super-admin/hospitals', {
    method: 'POST',
    token: superAdmin.token,
    body: {
      name: 'Alpha Synthetic Hospital',
      code: 'ALPHA-01',
      contactEmail: 'alpha@test.invalid',
      beds: 120,
      address: { city: 'Bengaluru', state: 'Karnataka' },
    },
  });
  assert.equal(h1Res.res.status, 201);
  const hospital1Id = h1Res.data.hospital._id;

  const h2Res = await api('/super-admin/hospitals', {
    method: 'POST',
    token: superAdmin.token,
    body: {
      name: 'Beta Synthetic Hospital',
      code: 'BETA-01',
      beds: 80,
    },
  });
  assert.equal(h2Res.res.status, 201);
  const hospital2Id = h2Res.data.hospital._id;

  // Verify Super Admin access generated immutable AuditLog entries
  assert.ok((await AuditLog.countDocuments({ actor: superAdmin.user._id })) >= 2);

  // 2. Provision hospital admins for both tenants
  const admin1Res = await api('/super-admin/admins', {
    method: 'POST',
    token: superAdmin.token,
    body: {
      name: 'Admin Alpha',
      email: 'admin1@test.invalid',
      password: 'Strong-Password-1234!',
      hospitalId: hospital1Id,
    },
  });
  assert.equal(admin1Res.res.status, 201);
  const admin1Token = makeToken(admin1Res.data.admin._id);

  const admin2 = await createUser({
    name: 'Admin Beta',
    email: 'admin2@test.invalid',
    role: 'hospital_admin',
    hospital: hospital2Id,
  });

  // Security: Hospital Admin cannot hit Super Admin routes
  const adminToSuper = await api('/super-admin/hospitals', { token: admin1Token });
  assert.equal(adminToSuper.res.status, 403);

  // 3. Create department in Hospital 1
  const deptRes = await api('/admin/departments', {
    method: 'POST',
    token: admin1Token,
    body: { name: 'Cardiology', head: 'Dr. Test', floor: '3rd Floor' },
  });
  assert.equal(deptRes.res.status, 201);
  const deptId = deptRes.data.department._id;

  // Duplicate department name rejected (case-insensitive)
  const dupDept = await api('/admin/departments', {
    method: 'POST',
    token: admin1Token,
    body: { name: 'cardiology' },
  });
  assert.equal(dupDept.res.status, 409);

  // 4. Provision doctor in Hospital 1 and lab staff in Hospital 1 & 2
  const docRes = await api('/doctors', {
    method: 'POST',
    token: admin1Token,
    body: {
      name: 'Dr. Kavita Rao',
      email: 'dr.kavita@test.invalid',
      password: 'Strong-Password-1234!',
      licenseNumber: 'KA-TEST-101',
      specialty: 'Cardiology',
      departmentId: deptId,
      qualifications: ['MBBS', 'MD'],
      experience: 12,
      fee: 800,
    },
  });
  assert.equal(docRes.res.status, 201);
  const doctorProfileId = docRes.data.doctor.id;
  const doctorUserId = docRes.data.doctor.userId;
  const doctorToken = makeToken(doctorUserId);

  const lab1Res = await api('/lab/staff', {
    method: 'POST',
    token: admin1Token,
    body: { name: 'Lab Tech One', email: 'lab1@test.invalid', password: 'Strong-Password-1234!' },
  });
  assert.equal(lab1Res.res.status, 201);
  const lab1Token = makeToken(lab1Res.data.staff._id);

  const lab2 = await createUser({
    name: 'Lab Tech Two',
    email: 'lab2@test.invalid',
    role: 'lab',
    hospital: hospital2Id,
  });

  // 5. Doctor updates availability (all days active so any test date works)
  const availRes = await api(`/doctors/${doctorProfileId}/availability`, {
    method: 'PUT',
    token: doctorToken,
    body: {
      workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      startTime: '09:00',
      endTime: '17:00',
      slotDuration: 15,
      dailyCapacity: 10,
    },
  });
  assert.equal(availRes.res.status, 200);

  // 6. Register two synthetic patients
  const pat1 = await createUser({
    name: 'Patient One',
    email: 'pat1@test.invalid',
    role: 'patient',
  });
  const pat2 = await createUser({
    name: 'Patient Two',
    email: 'pat2@test.invalid',
    role: 'patient',
  });

  // Security: patient cannot list other patients
  const patListDenied = await api('/patients', { token: pat1.token });
  assert.equal(patListDenied.res.status, 403);

  // Security: patient cannot read another patient's profile
  const patReadDenied = await api(`/patients/${pat2.user._id}`, { token: pat1.token });
  assert.equal(patReadDenied.res.status, 403);

  // Security: NoSQL operator injection rejected
  const injection = await api('/doctors?search[$ne]=foo');
  assert.equal(injection.res.status, 400);

  // 7. Patient 1 books appointment; duplicate slot rejected with 409
  const aptDate = nextWeekdayIso(1);
  const slotsRes = await api(`/doctors/${doctorProfileId}/slots?date=${aptDate}`);
  assert.equal(slotsRes.res.status, 200);
  const firstSlot = slotsRes.data.slots.find((s) => s.available);
  const secondSlot = slotsRes.data.slots.find((s) => s.available && s.key !== firstSlot.key);
  assert.ok(firstSlot && secondSlot);

  const book1 = await api('/appointments', {
    method: 'POST',
    token: pat1.token,
    body: { doctorId: doctorProfileId, date: aptDate, slotKey: firstSlot.key, reason: 'Checkup' },
  });
  assert.equal(book1.res.status, 201);
  assert.equal(book1.data.appointment.tokenNumber, 'T-001');
  const apt1Id = book1.data.appointment._id;

  const dupBook = await api('/appointments', {
    method: 'POST',
    token: pat2.token,
    body: { doctorId: doctorProfileId, date: aptDate, slotKey: firstSlot.key },
  });
  assert.equal(dupBook.res.status, 409);

  const book2 = await api('/appointments', {
    method: 'POST',
    token: pat2.token,
    body: { doctorId: doctorProfileId, date: aptDate, slotKey: secondSlot.key, reason: 'Followup' },
  });
  assert.equal(book2.res.status, 201);
  assert.equal(book2.data.appointment.tokenNumber, 'T-002');
  const apt2Id = book2.data.appointment._id;

  // Security: Patient 1 cannot access or cancel Patient 2's appointment
  const otherAptDenied = await api(`/appointments/${apt2Id}`, { token: pat1.token });
  assert.equal(otherAptDenied.res.status, 403);
  const otherCancelDenied = await api(`/appointments/${apt2Id}/cancel`, {
    method: 'PATCH',
    token: pat1.token,
  });
  assert.equal(otherCancelDenied.res.status, 403);

  // 8. Token Queue progression + privacy minimization
  const queuePatView = await api(`/queue/doctor/${doctorProfileId}?date=${aptDate}`, {
    token: pat1.token,
  });
  assert.equal(queuePatView.res.status, 200);
  const otherItem = queuePatView.data.items.find((i) => !i.isMine);
  assert.ok(otherItem);
  assert.equal('patient' in otherItem, false, 'Other patient PHI must be hidden');

  const callNext1 = await api(`/queue/doctor/${doctorProfileId}/call-next`, {
    method: 'POST',
    token: doctorToken,
    body: { date: aptDate },
  });
  assert.equal(callNext1.res.status, 200);
  assert.equal(callNext1.data.current.tokenNumber, 'T-001');

  // Cannot put second patient in consultation while first is active
  const invalidSecondInConsult = await api(`/queue/${apt2Id}/status`, {
    method: 'PATCH',
    token: doctorToken,
    body: { queueStatus: 'in_consultation' },
  });
  assert.equal(invalidSecondInConsult.res.status, 409);

  // 9. Doctor records Consultation (with followUpDate -> auto-creates FollowUp!)
  const consultRes = await api('/consultations', {
    method: 'POST',
    token: doctorToken,
    body: {
      patientId: pat1.user._id.toString(),
      appointmentId: apt1Id,
      chiefComplaint: 'Mild chest heaviness',
      symptoms: 'Occasional fatigue',
      observations: 'BP 130/85, HR 76',
      diagnosis: 'Borderline Hypertension',
      instructions: 'Reduce salt intake and walk daily',
      followUpDate: nextWeekdayIso(10),
    },
  });
  assert.equal(consultRes.res.status, 201);

  const followUpsPat1 = await api('/follow-ups', { token: pat1.token });
  assert.equal(followUpsPat1.res.status, 200);
  assert.equal(followUpsPat1.data.items.length, 1);

  // 10. Doctor issues Prescription; Patient 2 cannot view it
  const rxRes = await api('/prescriptions', {
    method: 'POST',
    token: doctorToken,
    body: {
      patientId: pat1.user._id.toString(),
      diagnosis: 'Borderline Hypertension',
      medicines: [{ name: 'Amlodipine 5mg', dosage: '1 tab', frequency: 'Once daily', duration: '30 days' }],
    },
  });
  assert.equal(rxRes.res.status, 201);
  const rxId = rxRes.data.prescription._id;

  assert.equal((await api(`/prescriptions/${rxId}`, { token: pat1.token })).res.status, 200);
  assert.equal((await api(`/prescriptions/${rxId}`, { token: pat2.token })).res.status, 403);

  // 11. Lab Order lifecycle + Private Lab Report upload + Download security
  const labReq = await api('/lab/requests', {
    method: 'POST',
    token: doctorToken,
    body: {
      patientId: pat1.user._id.toString(),
      tests: ['Lipid Profile'],
      priority: 'urgent',
    },
  });
  assert.equal(labReq.res.status, 201);
  const orderId = labReq.data.items[0]._id;

  // Cross-tenant Lab Tech 2 cannot update Hospital 1 lab order
  const crossLabUpdate = await api(`/lab/requests/${orderId}`, {
    method: 'PATCH',
    token: lab2.token,
    body: { status: 'sample_collected' },
  });
  assert.equal(crossLabUpdate.res.status, 403);

  // Invalid transition rejected
  const invalidLabSkip = await api(`/lab/requests/${orderId}`, {
    method: 'PATCH',
    token: lab1Token,
    body: { status: 'verified' },
  });
  assert.equal(invalidLabSkip.res.status, 409);

  // Valid transition
  const collected = await api(`/lab/requests/${orderId}`, {
    method: 'PATCH',
    token: lab1Token,
    body: { status: 'sample_collected' },
  });
  assert.equal(collected.res.status, 200);
  assert.ok(collected.data.order.sampleId);

  // Reject spoofed PDF (wrong magic bytes)
  const badForm = new FormData();
  badForm.append('requestId', orderId);
  badForm.append('patientId', pat1.user._id.toString());
  badForm.append('testName', 'Lipid Profile');
  badForm.append('file', new Blob(['not-a-real-pdf'], { type: 'application/pdf' }), 'fake.pdf');
  const badUpload = await api('/reports', { method: 'POST', token: lab1Token, body: badForm });
  assert.equal(badUpload.res.status, 400);

  // Valid PDF upload stored privately
  const pdfBuf = createSyntheticPdfBuffer({ title: 'Test Lipid Report', lines: ['Total: 180 mg/dL'] });
  const goodForm = new FormData();
  goodForm.append('requestId', orderId);
  goodForm.append('patientId', pat1.user._id.toString());
  goodForm.append('testName', 'Lipid Profile');
  goodForm.append('verificationStatus', 'verified');
  goodForm.append('summaryNotes', 'Normal results');
  goodForm.append('metrics', JSON.stringify([{ parameter: 'Total Cholesterol', value: '180 mg/dL', range: '<200', flag: 'Normal' }]));
  goodForm.append('file', new Blob([pdfBuf], { type: 'application/pdf' }), 'lipid.pdf');

  const uploadRes = await api('/reports', { method: 'POST', token: lab1Token, body: goodForm });
  assert.equal(uploadRes.res.status, 201);
  const reportId = uploadRes.data.report._id;
  assert.equal(uploadRes.data.report.fileStorage.storageKey, undefined, 'storageKey must not leak in JSON');

  // Patient 1 downloads report PDF securely
  const dlOk = await fetch(`${baseUrl}/api/v1/reports/${reportId}/download`, {
    headers: { authorization: `Bearer ${pat1.token}` },
  });
  assert.equal(dlOk.status, 200);
  assert.equal(dlOk.headers.get('x-content-type-options'), 'nosniff');
  const dlBuf = Buffer.from(await dlOk.arrayBuffer());
  assert.equal(dlBuf.subarray(0, 4).toString('ascii'), '%PDF');

  // Patient 2 & cross-tenant Hospital 2 Admin CANNOT download Patient 1's report
  const dlPat2 = await fetch(`${baseUrl}/api/v1/reports/${reportId}/download`, {
    headers: { authorization: `Bearer ${pat2.token}` },
  });
  assert.equal(dlPat2.status, 403);
  const dlAdmin2 = await fetch(`${baseUrl}/api/v1/reports/${reportId}/download`, {
    headers: { authorization: `Bearer ${admin2.token}` },
  });
  assert.equal(dlAdmin2.status, 403);

  // 12. Notifications & Dashboard summaries
  const notifRes = await api('/notifications', { token: pat1.token });
  assert.equal(notifRes.res.status, 200);
  assert.ok(notifRes.data.items.length >= 3);
  assert.ok(notifRes.data.unreadCount >= 3);

  const readAll = await api('/notifications/read-all', { method: 'PATCH', token: pat1.token });
  assert.equal(readAll.res.status, 200);

  for (const [rolePath, token] of [
    ['/dashboard/patient', pat1.token],
    ['/dashboard/doctor', doctorToken],
    ['/dashboard/lab', lab1Token],
    ['/dashboard/admin', admin1Token],
    ['/dashboard/super-admin', superAdmin.token],
  ]) {
    const dash = await api(rolePath, { token });
    assert.equal(dash.res.status, 200, `${rolePath} should return 200`);
    assert.equal(dash.data.success, true);
  }

  // 13. Cancel patient 2 appointment and confirm security header present
  const cancelRes = await api(`/appointments/${apt2Id}/cancel`, {
    method: 'PATCH',
    token: pat2.token,
    body: { reason: 'Schedule conflict' },
  });
  assert.equal(cancelRes.res.status, 200);
  assert.equal(cancelRes.data.appointment.status, 'cancelled');
  assert.ok(cancelRes.res.headers.get('x-request-id'));
  assert.equal(cancelRes.res.headers.get('x-powered-by'), null);
});
