import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envConfigPath = path.resolve(__dirname, '../src/config/env.js');

process.env.NODE_ENV = 'test';

const { env } = await import('../src/config/env.js');
const app = (await import('../src/app.js')).default;
const { User } = await import('../src/models/User.js');
const bcrypt = (await import('bcrypt')).default;
const jwt = (await import('jsonwebtoken')).default;
const { authTokenConfig } = await import('../src/services/authService.js');

const TEST_DB_NAME = 'nirogsetu_test';
let server;
let baseUrl;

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
});

test('production env config fails closed on missing secrets or wildcard CORS', async () => {
  const fileUrl = `file://${envConfigPath.replace(/\\/g, '/')}`;

  await assert.rejects(
    execFileAsync(process.execPath, ['--input-type=module', '-e', `import '${fileUrl}'`], {
      env: { NODE_ENV: 'production', MONGO_URI: '', JWT_SECRET: '' },
    })
  );

  await assert.rejects(
    execFileAsync(process.execPath, ['--input-type=module', '-e', `import '${fileUrl}'`], {
      env: {
        NODE_ENV: 'production',
        MONGO_URI: 'mongodb://127.0.0.1:27017/nirogsetu_prod',
        JWT_SECRET: 'short',
      },
    })
  );

  await assert.rejects(
    execFileAsync(process.execPath, ['--input-type=module', '-e', `import '${fileUrl}'`], {
      env: {
        NODE_ENV: 'production',
        MONGO_URI: 'mongodb://127.0.0.1:27017/nirogsetu_prod',
        JWT_SECRET: 'a'.repeat(40),
        CLIENT_ORIGIN: '*',
      },
    })
  );
});

test('CORS, invalid ObjectId, malformed JSON, and oversized uploads fail safely', async () => {
  const corsDenied = await fetch(`${baseUrl}/api/v1/health`, {
    headers: { origin: 'https://malicious.example.invalid' },
  });
  assert.equal(corsDenied.status, 403);

  const malformed = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{bad json',
  });
  assert.equal(malformed.status, 400);
  const malformedBody = await malformed.json();
  assert.equal(malformedBody.stack, undefined);

  const badId = await fetch(`${baseUrl}/api/v1/doctors/not-an-object-id`);
  assert.equal(badId.status, 400);

  const notFound = await fetch(`${baseUrl}/api/v1/does-not-exist`);
  assert.equal(notFound.status, 404);

  const labUser = await User.create({
    name: 'Sec Lab',
    email: 'seclab@test.invalid',
    passwordHash: await bcrypt.hash('Test-only-Password-948!', 4),
    role: 'lab',
    status: 'active',
    hospital: new mongoose.Types.ObjectId(),
    sessionVersion: 0,
  });
  const token = jwt.sign({ sv: 0 }, env.jwtSecret, {
    algorithm: 'HS256',
    subject: labUser._id.toString(),
    issuer: authTokenConfig.issuer,
    audience: authTokenConfig.audience,
    expiresIn: '1h',
  });

  const huge = new Uint8Array(env.maxUploadBytes + 1024);
  huge[0] = 0x25; huge[1] = 0x50; huge[2] = 0x44; huge[3] = 0x46;
  const form = new FormData();
  form.append('patientId', labUser._id.toString());
  form.append('testName', 'Huge PDF');
  form.append('file', new Blob([huge], { type: 'application/pdf' }), 'huge.pdf');
  const uploadRes = await fetch(`${baseUrl}/api/v1/reports`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    body: form,
  });
  assert.equal(uploadRes.status, 413);
});

test('CLIENT_ORIGIN trailing slash is normalized in production', async () => {
  const fileUrl = `file://${envConfigPath.replace(/\\/g, '/')}`;
  const { stdout } = await execFileAsync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import { env } from '${fileUrl}'; console.log(JSON.stringify(env.clientOrigins));`,
    ],
    {
      env: {
        NODE_ENV: 'production',
        MONGO_URI: 'mongodb://127.0.0.1:27017/nirogsetu_prod',
        JWT_SECRET: 'a'.repeat(40),
        CLIENT_ORIGIN: 'https://nirog-setu-fawn.vercel.app/, http://localhost:5173/',
      },
    }
  );
  assert.deepEqual(JSON.parse(stdout.trim()), [
    'https://nirog-setu-fawn.vercel.app',
    'http://localhost:5173',
  ]);
});
