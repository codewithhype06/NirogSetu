import mongoose from 'mongoose';
import { AppError } from '../middleware/errorHandler.js';

export function isValidObjectId(value) {
  return typeof value === 'string'
    ? /^[a-f\d]{24}$/i.test(value)
    : value instanceof mongoose.Types.ObjectId;
}

export function assertObjectId(value, label = 'identifier') {
  if (!isValidObjectId(value)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return value.toString();
}

export function validateObjectKeys(value, allowedKeys, label = 'Request body') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new AppError(`${label} must be a JSON object`, 400);
  }
  const unexpectedKeys = Object.keys(value).filter((key) => !allowedKeys.includes(key));
  if (unexpectedKeys.length) {
    throw new AppError(`${label} contains unsupported fields: ${unexpectedKeys.join(', ')}`, 400);
  }
}

export function cleanString(value, { label = 'Field', min = 0, max = 500, required = false } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new AppError(`${label} is required`, 400);
    return undefined;
  }
  if (typeof value !== 'string') {
    throw new AppError(`${label} must be a string`, 400);
  }
  const trimmed = value.trim();
  if (required && trimmed.length === 0) {
    throw new AppError(`${label} is required`, 400);
  }
  if (trimmed.length < min || trimmed.length > max) {
    throw new AppError(`${label} must be between ${min} and ${max} characters`, 400);
  }
  return trimmed;
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isValidTime24(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function parsePagination(query = {}, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const rawPage = Number(query.page ?? 1);
  const rawLimit = Number(query.limit ?? defaultLimit);
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, maxLimit) : defaultLimit;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export function parseSafeSort(rawSort, allowedFields, fallback = { createdAt: -1 }) {
  if (!rawSort || typeof rawSort !== 'string') return fallback;
  const trimmed = rawSort.trim();
  const isDesc = trimmed.startsWith('-');
  const field = isDesc ? trimmed.slice(1) : trimmed;
  if (!allowedFields.includes(field)) {
    return fallback;
  }
  return { [field]: isDesc ? -1 : 1 };
}

export function buildPaginatedResponse(items, total, { page, limit }) {
  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
