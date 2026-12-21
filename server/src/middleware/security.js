import crypto from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

export function attachRequestId(req, res, next) {
  const incoming = req.get('x-request-id');
  const requestId =
    typeof incoming === 'string' && /^[\w\-.:]{1,100}$/.test(incoming)
      ? incoming
      : crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);
  next();
}

function hasDangerousKey(value, depth = 0) {
  if (depth > 8 || !value || typeof value !== 'object') {
    return false;
  }
  if (Array.isArray(value)) {
    return value.some((item) => hasDangerousKey(item, depth + 1));
  }
  for (const [key, nested] of Object.entries(value)) {
    if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return true;
    }
    if (hasDangerousKey(nested, depth + 1)) {
      return true;
    }
  }
  return false;
}

export function rejectNoSqlOperators(req, _res, next) {
  if (hasDangerousKey(req.body) || hasDangerousKey(req.query) || hasDangerousKey(req.params)) {
    return next(new AppError('Request contains disallowed query or field operators', 400));
  }
  next();
}

export const apiRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  limit: env.rateLimitMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    status: 'fail',
    message: 'Too many requests. Please slow down and try again shortly.',
  },
});

export const authRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  limit: env.authRateLimitMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  message: {
    success: false,
    status: 'fail',
    message: 'Too many authentication attempts. Please try again later.',
  },
});
