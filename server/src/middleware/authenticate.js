import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';
import { authTokenConfig } from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { User } from '../models/User.js';

async function verifyRequestToken(req) {
  const authorization = req.get('authorization') || '';
  const match = /^Bearer ([^\s]+)$/i.exec(authorization);
  if (!match) {
    return null;
  }

  let claims;
  try {
    claims = jwt.verify(match[1], env.jwtSecret, {
      algorithms: ['HS256'],
      issuer: authTokenConfig.issuer,
      audience: authTokenConfig.audience,
    });
  } catch {
    throw new AppError('Invalid or expired authentication token', 401);
  }

  if (
    typeof claims === 'string' ||
    typeof claims.sub !== 'string' ||
    !Number.isInteger(claims.sv) ||
    claims.sv < 0
  ) {
    throw new AppError('Invalid authentication token', 401);
  }

  const user = await User.findById(claims.sub).select('+sessionVersion');
  if (!user || user.status !== 'active' || user.sessionVersion !== claims.sv) {
    throw new AppError('Invalid or expired authentication token', 401);
  }

  return user;
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const user = await verifyRequestToken(req);
  if (!user) {
    throw new AppError('Authentication required', 401);
  }
  req.authUser = user;
  next();
});

export const optionalAuthenticate = asyncHandler(async (req, _res, next) => {
  const user = await verifyRequestToken(req);
  if (user) {
    req.authUser = user;
  }
  next();
});
