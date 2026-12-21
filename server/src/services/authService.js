import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { User } from '../models/User.js';

const BCRYPT_ROUNDS = 12;
const TOKEN_ISSUER = 'nirogsetu-api';
const TOKEN_AUDIENCE = 'nirogsetu-client';
const PROFILE_FIELDS = Object.freeze(['dateOfBirth', 'gender', 'phone', 'address']);

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function validateObjectKeys(value, allowedKeys, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new AppError(`${label} must be a JSON object`, 400);
  }

  const unexpectedKeys = Object.keys(value).filter((key) => !allowedKeys.includes(key));
  if (unexpectedKeys.length) {
    throw new AppError(`${label} contains unsupported fields`, 400);
  }
}

function validateEmail(email) {
  return (
    typeof email === 'string' &&
    email.trim().length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  );
}

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    hospital: user.hospital ? user.hospital.toString() : null,
  };
}

function createAccessToken(user) {
  return jwt.sign(
    { sv: user.sessionVersion },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      subject: user._id.toString(),
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
      expiresIn: env.jwtExpiresIn,
    }
  );
}

function validateRegistration(body) {
  validateObjectKeys(
    body,
    ['name', 'email', 'password', ...PROFILE_FIELDS],
    'Registration'
  );

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (name.length < 2 || name.length > 120) {
    throw new AppError('Name must be between 2 and 120 characters', 400);
  }
  if (!validateEmail(body.email)) {
    throw new AppError('A valid email address is required', 400);
  }
  if (
    typeof body.password !== 'string' ||
    body.password.length < 10 ||
    Buffer.byteLength(body.password, 'utf8') > 72
  ) {
    throw new AppError('Password must be at least 10 characters and no more than 72 bytes', 400);
  }
  if (
    body.dateOfBirth !== undefined &&
    (typeof body.dateOfBirth !== 'string' ||
      Number.isNaN(Date.parse(body.dateOfBirth)))
  ) {
    throw new AppError('Date of birth must be a valid date string', 400);
  }
  if (
    body.gender !== undefined &&
    !['female', 'male', 'non_binary', 'other', 'prefer_not_to_say'].includes(body.gender)
  ) {
    throw new AppError('Gender value is invalid', 400);
  }
  if (body.phone !== undefined && (typeof body.phone !== 'string' || body.phone.length > 32)) {
    throw new AppError('Phone must be a string of at most 32 characters', 400);
  }
  if (body.address !== undefined) {
    validateObjectKeys(
      body.address,
      ['line1', 'line2', 'city', 'state', 'postalCode', 'country'],
      'Address'
    );
    for (const [key, value] of Object.entries(body.address)) {
      const maxLength = ['line1', 'line2'].includes(key) ? 160 : key === 'postalCode' ? 20 : 100;
      if (typeof value !== 'string' || value.length > maxLength) {
        throw new AppError(`Address ${key} is invalid`, 400);
      }
    }
  }

  return {
    name,
    email: normalizeEmail(body.email),
    password: body.password,
    profile: Object.fromEntries(
      PROFILE_FIELDS.filter((field) => body[field] !== undefined).map((field) => [
        field,
        field === 'dateOfBirth' ? new Date(body[field]) : body[field],
      ])
    ),
  };
}

function validateCredentials(body) {
  validateObjectKeys(body, ['email', 'password'], 'Login');
  if (!validateEmail(body.email) || typeof body.password !== 'string' || !body.password) {
    throw new AppError('Email and password are required', 400);
  }
  if (Buffer.byteLength(body.password, 'utf8') > 72) {
    throw new AppError('Invalid email or password', 401);
  }
  return { email: normalizeEmail(body.email), password: body.password };
}

export async function registerPatient(body) {
  const input = validateRegistration(body);
  const existingUser = await User.exists({ email: input.email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  const user = new User({
    name: input.name,
    email: input.email,
    passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
    role: 'patient',
    status: 'active',
    sessionVersion: 0,
  });

  await user.save();
  try {
    const profile = await PatientProfile.create({
      user: user._id,
      ...input.profile,
    });
    const publicUser = serializeUser(user);
    return {
      user: publicUser,
      profile,
      accessToken: createAccessToken(user),
    };
  } catch (error) {
    try {
      await User.deleteOne({ _id: user._id });
    } catch (cleanupError) {
      console.error('[NirogSetu Auth] Failed to roll back incomplete registration:', cleanupError);
    }
    throw error;
  }
}

export async function login(body) {
  const { email, password } = validateCredentials(body);
  const user = await User.findOne({ email }).select('+passwordHash +sessionVersion');
  if (!user || user.status !== 'active') {
    throw new AppError('Invalid email or password', 401);
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password', 401);
  }

  return {
    user: serializeUser(user),
    accessToken: createAccessToken(user),
  };
}

export async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user || user.status !== 'active') {
    throw new AppError('Authentication required', 401);
  }
  return serializeUser(user);
}

export async function invalidateUserSessions(userId) {
  const result = await User.updateOne(
    { _id: userId, status: 'active' },
    { $inc: { sessionVersion: 1 } }
  );
  if (result.matchedCount !== 1) {
    throw new AppError('Authentication required', 401);
  }
}

export const authTokenConfig = Object.freeze({
  issuer: TOKEN_ISSUER,
  audience: TOKEN_AUDIENCE,
});
