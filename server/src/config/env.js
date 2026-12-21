import { randomBytes } from 'node:crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const clientOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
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
  !/replace_with|change_me|placeholder/i.test(secret);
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

if (!isProduction && configuredJwtSecret && !isValidJwtSecret(configuredJwtSecret)) {
  console.warn(
    '[NirogSetu Auth] Ignoring a weak or placeholder JWT_SECRET; using a temporary development key.'
  );
}

export const env = {
  nodeEnv,
  port: Number(process.env.PORT || 5000),
  clientOrigins,
  mongoUri,
  mongoRequired: isProduction || nodeEnv === 'test' || process.env.MONGO_REQUIRED === 'true',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  testMongoUri,
};
