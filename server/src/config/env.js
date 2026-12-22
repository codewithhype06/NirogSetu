import { randomBytes } from 'node:crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const clientOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const testMongoUri =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/nirogsetu_test';
const mongoUri = isProduction
  ? process.env.MONGO_URI
  : nodeEnv === 'test'
    ? testMongoUri
    : process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/nirogsetu';
const configuredJwtSecret = process.env.JWT_SECRET;
const isValidJwtSecret = (secret) =>
  typeof secret === 'string' &&
  Buffer.byteLength(secret, 'utf8') >= 32 &&
  !/replace_with|change_me|placeholder|example|secret_here/i.test(secret);
const jwtSecret = isProduction
  ? configuredJwtSecret
  : isValidJwtSecret(configuredJwtSecret)
    ? configuredJwtSecret
    : randomBytes(32).toString('hex');

if (isProduction && !mongoUri) {
  throw new Error('MONGO_URI must be configured in production.');
}

if (isProduction && !isValidJwtSecret(jwtSecret)) {
  throw new Error('JWT_SECRET must be configured with at least 32 bytes in production.');
}

if (isProduction && clientOrigins.some((origin) => origin === '*')) {
  throw new Error('CLIENT_ORIGIN must not contain wildcard "*" in production.');
}

if (isProduction && !process.env.CLIENT_ORIGIN) {
  console.warn(
    '[NirogSetu CORS] CLIENT_ORIGIN is not set in production; defaulting to http://localhost:5173. Set CLIENT_ORIGIN to your deployed frontend origin (e.g. https://nirog-setu-fawn.vercel.app).'
  );
}

if (!isProduction && configuredJwtSecret && !isValidJwtSecret(configuredJwtSecret)) {
  console.warn(
    '[NirogSetu Auth] Ignoring a weak or placeholder JWT_SECRET; using a temporary development key.'
  );
}

const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port between 1 and 65535.');
}

const defaultUploadDir =
  nodeEnv === 'test'
    ? path.resolve(__dirname, '../../private_uploads_test')
    : path.resolve(__dirname, '../../private_uploads');

const uploadDir = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : defaultUploadDir;

export const env = {
  nodeEnv,
  isProduction,
  port,
  clientOrigins,
  mongoUri,
  mongoRequired: isProduction || nodeEnv === 'test' || process.env.MONGO_REQUIRED === 'true',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  testMongoUri,
  uploadDir,
  maxUploadBytes: Number(process.env.MAX_UPLOAD_BYTES || 5 * 1024 * 1024),
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX || (nodeEnv === 'test' ? 10000 : 300)),
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX || (nodeEnv === 'test' ? 1000 : 30)),
};
