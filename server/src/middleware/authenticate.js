import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';
import { authTokenConfig } from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { User } from '../models/User.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authorization = req.get('authorization') || '';
  const match = /^Bearer ([^\s]+)$/i.exec(authorization);
  if (!match) {
    throw new AppError('Authentication required', 401);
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
  if (
    !user ||
    user.status !== 'active' ||
    user.sessionVersion !== claims.sv
  ) {
    throw new AppError('Invalid or expired authentication token', 401);
  }

  req.authUser = user;
  next();
});
