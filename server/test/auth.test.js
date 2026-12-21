import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import express from 'express';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';

const { env } = await import('../src/config/env.js');
const { getHealthStatus } = await import('../src/controllers/healthController.js');
const { authenticate } = await import('../src/middleware/authenticate.js');
const { errorHandler, notFoundHandler } = await import('../src/middleware/errorHandler.js');
const {
  requireAuditedSuperAdmin,
  requireHospitalScope,
  requirePatientOwnership,
  requireRoles,
} = await import('../src/middleware/authorization.js');
const { AuditLog } = await import('../src/models/AuditLog.js');
const { PatientProfile } = await import('../src/models/PatientProfile.js');
const { User } = await import('../src/models/User.js');
const apiRoutes = (await import('../src/routes/index.js')).default;
const { authTokenConfig } = await import('../src/services/authService.js');

const TEST_DB_NAME = 'nirogsetu_test';
let server;
let baseUrl;
let testApp;
let hospitalOne;
let hospitalTwo;

function assertIsolatedTestDatabase(uri) {
  const parsed = new URL(uri);
  const databaseName = decodeURIComponent(parsed.pathname.slice(1));
  assert.ok(
    parsed.protocol === 'mongodb:' || parsed.protocol === 'mongodb+srv:',
    'TEST_MONGO_URI must use the MongoDB protocol'
  );
  assert.equal(
    databaseName,
    TEST_DB_NAME,
    `Tests require the dedicated ${TEST_DB_NAME} database; refusing database "${databaseName}"`
  );
  assert.notEqual(databaseName, 'nirogsetu');
}

function makeToken(userId, sessionVersion = 0, expiresIn = '1h') {
  return jwt.sign(
    { sv: sessionVersion },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      subject: userId.toString(),
      issuer: authTokenConfig.issuer,
      audience: authTokenConfig.audience,
      expiresIn,
    }
  );
}

async function request(path, { method = 'GET', body, token, headers = {} } = {}) {
  return fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function createUser({ role = 'patient', status = 'active', hospital = null, email }) {
  const password = 'Test-only-Password-948!';
  const user = await User.create({
    name: 'Test User',
    email,
    passwordHash: await bcrypt.hash(password, 4),
    role,
    status,
    hospital,
    sessionVersion: 0,
  });
  return { user, token: makeToken(user._id), password };
}

before(async () => {
  assertIsolatedTestDatabase(env.testMongoUri);
  assert.equal(env.mongoUri, env.testMongoUri, 'Test mode must select TEST_MONGO_URI');

  await mongoose.connect(env.testMongoUri, { serverSelectionTimeoutMS: 3000 });
  assert.equal(mongoose.connection.name, TEST_DB_NAME);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));

  hospitalOne = new mongoose.Types.ObjectId();
  hospitalTwo = new mongoose.Types.ObjectId();

  testApp = express();
  testApp.use(express.json({ limit: '2mb' }));
  testApp.get('/health', getHealthStatus);
  testApp.use('/api/v1', apiRoutes);
  testApp.get(
    '/__test/role',
    authenticate,
    requireRoles('hospital_admin'),
    (_req, res) => {
      res.status(200).json({ success: true });
    }
  );
  testApp.get(
    '/__test/patient/:patientId',
    authenticate,
    requirePatientOwnership(),
    (req, res) => res.status(200).json({ patientId: req.patientId.toString() })
  );
  testApp.get(
    '/__test/hospital/:hospitalId',
    authenticate,
    requireHospitalScope(),
    (req, res) => res.status(200).json({ hospitalId: req.hospitalId })
  );
  testApp.get(
    '/__test/super-admin',
    authenticate,
    requireAuditedSuperAdmin({
      action: 'test.access',
      resourceType: 'test-route',
    }),
    (_req, res) => res.status(200).json({ success: true })
  );
  testApp.use(notFoundHandler);
  testApp.use(errorHandler);

  assert.throws(() => requireRoles('super_admin'), TypeError);

  server = testApp.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  if (mongoose.connection.readyState !== 0) {
    assert.equal(mongoose.connection.name, TEST_DB_NAME);
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

test('authentication endpoints and authorization middleware enforce expected access', async () => {
  const registration = await request('/api/v1/auth/register', {
    method: 'POST',
    body: {
      name: 'Synthetic Test Patient',
      email: '  Patient.TEST@Example.invalid ',
      password: 'Test-only-Password-948!',
    },
  });
  assert.equal(registration.status, 201);
  const registrationBody = await registration.json();
  assert.equal(registrationBody.user.email, 'patient.test@example.invalid');
  assert.equal(registrationBody.user.role, 'patient');
  assert.ok(registrationBody.accessToken);
  assert.equal('password' in registrationBody, false);
  assert.equal('passwordHash' in registrationBody.user, false);
  assert.equal('sessionVersion' in registrationBody.user, false);

  const createdPatient = await User.findById(registrationBody.user.id).select('+passwordHash');
  assert.ok(createdPatient.passwordHash.startsWith('$2'));
  const createdProfile = await PatientProfile.findOne({ user: createdPatient._id });
  assert.ok(createdProfile);

  const duplicate = await request('/api/v1/auth/register', {
    method: 'POST',
    body: {
      name: 'Synthetic Duplicate',
      email: 'patient.test@example.invalid',
      password: 'Test-only-Password-948!',
    },
  });
  assert.equal(duplicate.status, 409);

  const invalidRegistration = await request('/api/v1/auth/register', {
    method: 'POST',
    body: {
      name: 'X',
      email: 'invalid',
      password: 'short',
    },
  });
  assert.equal(invalidRegistration.status, 400);

  const escalatedRegistration = await request('/api/v1/auth/register', {
    method: 'POST',
    body: {
      name: 'Synthetic Escalation',
      email: 'escalation@example.invalid',
      password: 'Test-only-Password-948!',
      role: 'super_admin',
    },
  });
  assert.equal(escalatedRegistration.status, 400);

  const login = await request('/api/v1/auth/login', {
    method: 'POST',
    body: {
      email: ' PATIENT.TEST@example.invalid ',
      password: 'Test-only-Password-948!',
    },
  });
  assert.equal(login.status, 200);
  const loginBody = await login.json();
  assert.ok(loginBody.accessToken);
  assert.equal('passwordHash' in loginBody.user, false);

  const incorrectPassword = await request('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'patient.test@example.invalid', password: 'incorrect-password' },
  });
  assert.equal(incorrectPassword.status, 401);
  assert.equal((await incorrectPassword.json()).message, 'Invalid email or password');

  const noToken = await request('/api/v1/auth/me');
  assert.equal(noToken.status, 401);

  const malformedToken = await request('/api/v1/auth/me', { token: 'not-a-valid-token' });
  assert.equal(malformedToken.status, 401);

  const expiredToken = await request('/api/v1/auth/me', {
    token: makeToken(createdPatient._id, 0, -1),
  });
  assert.equal(expiredToken.status, 401);

  const me = await request('/api/v1/auth/me', { token: loginBody.accessToken });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).user.id, createdPatient._id.toString());

  const roleDenied = await request('/__test/role', { token: loginBody.accessToken });
  assert.equal(roleDenied.status, 403);

  const ownPatientProfile = await request(`/__test/patient/${createdProfile._id}`, {
    token: loginBody.accessToken,
  });
  assert.equal(ownPatientProfile.status, 200);

  const otherPatient = await createUser({
    email: 'other.patient@example.invalid',
  });
  const otherPatientProfile = await PatientProfile.create({ user: otherPatient.user._id });
  const patientDenied = await request(`/__test/patient/${otherPatientProfile._id}`, {
    token: loginBody.accessToken,
  });
  assert.equal(patientDenied.status, 403);

  const tenantUser = await createUser({
    role: 'hospital_admin',
    hospital: hospitalOne,
    email: 'tenant.admin@example.invalid',
  });
  const allowedRole = await request('/__test/role', { token: tenantUser.token });
  assert.equal(allowedRole.status, 200);
  const sameHospital = await request(`/__test/hospital/${hospitalOne}`, {
    token: tenantUser.token,
  });
  assert.equal(sameHospital.status, 200);
  const crossHospital = await request(`/__test/hospital/${hospitalTwo}`, {
    token: tenantUser.token,
  });
  assert.equal(crossHospital.status, 403);

  const inactive = await createUser({
    status: 'inactive',
    email: 'inactive.patient@example.invalid',
  });
  const inactiveResponse = await request('/api/v1/auth/me', { token: inactive.token });
  assert.equal(inactiveResponse.status, 401);

  const superAdmin = await createUser({
    role: 'super_admin',
    email: 'superadmin@example.invalid',
  });
  const unauditedHospitalAccess = await request(
    `/__test/hospital/${hospitalOne}`,
    { token: superAdmin.token }
  );
  assert.equal(unauditedHospitalAccess.status, 403);
  const auditedAccess = await request('/__test/super-admin', { token: superAdmin.token });
  assert.equal(auditedAccess.status, 200);
  assert.equal(
    await AuditLog.countDocuments({
      actor: superAdmin.user._id,
      action: 'test.access',
      resourceType: 'test-route',
    }),
    1
  );

  const logout = await request('/api/v1/auth/logout', {
    method: 'POST',
    token: loginBody.accessToken,
  });
  assert.equal(logout.status, 200);
  const afterLogout = await request('/api/v1/auth/me', { token: loginBody.accessToken });
  assert.equal(afterLogout.status, 401);

  const health = await request('/api/v1/health');
  assert.equal(health.status, 200);
  assert.equal((await health.json()).success, true);
});
