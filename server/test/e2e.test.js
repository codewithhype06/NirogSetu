import assert from 'node:assert/strict';
import fs from 'node:fs';
import { after, before, test } from 'node:test';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';

const { env } = await import('../src/config/env.js');
const app = (await import('../src/app.js')).default;
const { AuditLog } = await import('../src/models/AuditLog.js');
const { Department } = await import('../src/models/Department.js');
const { DoctorProfile } = await import('../src/models/DoctorProfile.js');
const { Hospital } = await import('../src/models/Hospital.js');
const { User } = await import('../src/models/User.js');
const { createSyntheticPdfBuffer } = await import('../src/utils/upload.js');

const TEST_DB_NAME = 'nirogsetu_test';
let server;
let baseUrl;

function tomorrowIso() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

async function api(path, { method = 'GET', body, token } = {}) {
  const isFormData = body instanceof FormData;
  const res = await fetch(`${baseUrl}/api/v1${path}`, {
    method,
    headers: {
      ...(body === undefined || isFormData ? {} : { 'content-type': 'application/json' }),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: isFormData ? body : JSON.stringify(body) }),
  });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : null;
  return { res, data };
}

before(async () => {
  const parsed = new URL(env.testMongoUri);
  assert.equal(decodeURIComponent(parsed.pathname.slice(1)), TEST_DB_NAME);
  await mongoose.connect(env.testMongoUri, { serverSelectionTimeoutMS: 3000 });
  assert.equal(mongoose.connection.name, TEST_DB_NAME);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState !== 0) {
    assert.equal(mongoose.connection.name, TEST_DB_NAME);
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
  fs.rmSync(env.uploadDir, { recursive: true, force: true });
});

test('E2E multi-role journeys: patient, doctor, lab, hospital admin, super admin', async () => {
  // Bootstrap super admin & hospital fixtures
  const pass = 'Synthetic-E2E-Pass-2026!';
  const hash = await bcrypt.hash(pass, 4);

  const superUser = await User.create({
    name: 'E2E Super Admin',
    email: 'super.e2e@test.invalid',
    passwordHash: hash,
    role: 'super_admin',
    status: 'active',
  });

  // SUPER ADMIN JOURNEY
  const superLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'super.e2e@test.invalid', password: pass },
  });
  assert.equal(superLogin.res.status, 200);
  const superToken = superLogin.data.accessToken;

  const hA = await api('/super-admin/hospitals', {
    method: 'POST',
    token: superToken,
    body: { name: 'E2E Hospital Alpha', code: 'E2E-A', beds: 100 },
  });
  assert.equal(hA.res.status, 201);
  const hospitalAId = hA.data.hospital._id;

  const hB = await Hospital.create({ name: 'E2E Hospital Beta', slug: 'e2e-beta', code: 'E2E-B', status: 'active' });
  await Department.create({ hospital: hB._id, name: 'Neurology', status: 'active' });

  const adminA = await api('/super-admin/admins', {
    method: 'POST',
    token: superToken,
    body: { name: 'Admin A', email: 'admin.a@test.invalid', password: pass, hospitalId: hospitalAId },
  });
  assert.equal(adminA.res.status, 201);

  const auditRes = await api('/super-admin/audit-logs', { token: superToken });
  assert.equal(auditRes.res.status, 200);
  assert.ok(auditRes.data.items.length >= 2);
  assert.ok((await AuditLog.countDocuments({ actor: superUser._id })) >= 2);

  // HOSPITAL ADMIN JOURNEY
  const adminLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin.a@test.invalid', password: pass },
  });
  assert.equal(adminLogin.res.status, 200);
  const adminToken = adminLogin.data.accessToken;

  const deptA = await api('/admin/departments', {
    method: 'POST',
    token: adminToken,
    body: { name: 'Cardiology', floor: '2nd Floor' },
  });
  assert.equal(deptA.res.status, 201);

  // Cross-hospital update denied for Hospital Admin A
  const crossHospPatch = await api(`/hospitals/${hB._id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { beds: 999 },
  });
  assert.equal(crossHospPatch.res.status, 403);

  const docCreate = await api('/doctors', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Dr. E2E Cardiologist',
      email: 'doc.e2e@test.invalid',
      password: pass,
      licenseNumber: 'E2E-DOC-01',
      specialty: 'Cardiology',
      departmentId: deptA.data.department._id,
      fee: 700,
      availability: {
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        startTime: '09:00',
        endTime: '17:00',
        slotDuration: 15,
        dailyCapacity: 20,
      },
    },
  });
  assert.equal(docCreate.res.status, 201);
  const docProfileId = docCreate.data.doctor.id;

  const labCreate = await api('/admin/staff', {
    method: 'POST',
    token: adminToken,
    body: { name: 'Lab E2E Tech', email: 'lab.e2e@test.invalid', password: pass },
  });
  assert.equal(labCreate.res.status, 201);

  // PATIENT JOURNEY: Register -> Update Profile -> Book -> Logout -> Re-login -> Verify Persistence
  const reg = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Synthetic E2E Patient',
      email: 'pat.e2e@test.invalid',
      password: pass,
      phone: '+91 90000 00001',
    },
  });
  assert.equal(reg.res.status, 201);
  const patId = reg.data.user.id;
  let patToken = reg.data.accessToken;

  const profUpdate = await api('/patients/me', {
    method: 'PATCH',
    token: patToken,
    body: { bloodGroup: 'B+', emergencyContactName: 'Guardian Test', allergies: ['Dust'] },
  });
  assert.equal(profUpdate.res.status, 200);
  assert.equal(profUpdate.data.patient.bloodGroup, 'B+');

  const date = tomorrowIso();
  const slots = await api(`/doctors/${docProfileId}/slots?date=${date}`);
  const slot = slots.data.slots.find((s) => s.available);
  assert.ok(slot);

  const apt = await api('/appointments', {
    method: 'POST',
    token: patToken,
    body: { doctorId: docProfileId, date, slotKey: slot.key, reason: 'Annual heart check' },
  });
  assert.equal(apt.res.status, 201);
  const aptId = apt.data.appointment._id;

  // Logout & confirm old token rejected
  assert.equal((await api('/auth/logout', { method: 'POST', token: patToken })).res.status, 200);
  assert.equal((await api('/auth/me', { token: patToken })).res.status, 401);

  // Re-login & confirm persisted data
  const reLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'pat.e2e@test.invalid', password: pass },
  });
  assert.equal(reLogin.res.status, 200);
  patToken = reLogin.data.accessToken;

  const persistedApts = await api('/appointments', { token: patToken });
  assert.equal(persistedApts.res.status, 200);
  assert.equal(persistedApts.data.items.length, 1);

  // DOCTOR JOURNEY: Login -> View Appointments -> Consult -> Rx -> Lab Request -> Complete Apt
  const docLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'doc.e2e@test.invalid', password: pass },
  });
  assert.equal(docLogin.res.status, 200);
  const docToken = docLogin.data.accessToken;

  const docApts = await api('/appointments', { token: docToken });
  assert.equal(docApts.data.items.length, 1);

  const con = await api('/consultations', {
    method: 'POST',
    token: docToken,
    body: {
      patientId: patId,
      appointmentId: aptId,
      chiefComplaint: 'Routine check',
      symptoms: 'None',
      observations: 'BP 120/80',
      diagnosis: 'Healthy baseline',
      instructions: 'Stay active',
    },
  });
  assert.equal(con.res.status, 201);

  const rx = await api('/prescriptions', {
    method: 'POST',
    token: docToken,
    body: {
      patientId: patId,
      diagnosis: 'Preventive wellness',
      medicines: [{ name: 'Vitamin D3', dosage: '60k IU', frequency: 'Weekly', duration: '8 weeks' }],
    },
  });
  assert.equal(rx.res.status, 201);

  const labReq = await api('/lab/requests', {
    method: 'POST',
    token: docToken,
    body: { patientId: patId, tests: ['CBC'], priority: 'routine' },
  });
  assert.equal(labReq.res.status, 201);
  const orderId = labReq.data.items[0]._id;

  const completeApt = await api(`/appointments/${aptId}/status`, {
    method: 'PATCH',
    token: docToken,
    body: { status: 'completed' },
  });
  assert.equal(completeApt.res.status, 200);

  // LAB JOURNEY: Login -> Update Status -> Upload Report -> Patient Downloads
  const labLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'lab.e2e@test.invalid', password: pass },
  });
  assert.equal(labLogin.res.status, 200);
  const labToken = labLogin.data.accessToken;

  assert.equal(
    (await api(`/lab/requests/${orderId}`, { method: 'PATCH', token: labToken, body: { status: 'sample_collected' } })).res.status,
    200
  );
  assert.equal(
    (await api(`/lab/requests/${orderId}`, { method: 'PATCH', token: labToken, body: { status: 'in_processing' } })).res.status,
    200
  );

  const pdfBuf = createSyntheticPdfBuffer({ title: 'E2E CBC Report', lines: ['Hemoglobin: 14.2 g/dL'] });
  const form = new FormData();
  form.append('requestId', orderId);
  form.append('patientId', patId);
  form.append('testName', 'CBC');
  form.append('verificationStatus', 'verified');
  form.append('summaryNotes', 'Normal CBC');
  form.append('file', new Blob([pdfBuf], { type: 'application/pdf' }), 'e2e_cbc.pdf');
  const upload = await api('/reports', { method: 'POST', token: labToken, body: form });
  assert.equal(upload.res.status, 201);
  const reportId = upload.data.report._id;

  // Patient sees persisted Rx & Lab Report & can download PDF
  assert.equal((await api('/prescriptions', { token: patToken })).data.items.length, 1);
  assert.equal((await api('/reports', { token: patToken })).data.items.length, 1);
  const dl = await fetch(`${baseUrl}/api/v1/reports/${reportId}/download`, {
    headers: { authorization: `Bearer ${patToken}` },
  });
  assert.equal(dl.status, 200);

  // Doctor & Lab cannot access each other's restricted endpoints
  assert.equal((await api('/admin/departments', { method: 'POST', token: docToken, body: { name: 'Hack' } })).res.status, 403);
  assert.equal((await api('/prescriptions', { token: labToken })).res.status, 403);

  // Confirm DoctorProfile count in DB matches
  assert.equal(await DoctorProfile.countDocuments({ hospital: hospitalAId }), 1);
});
