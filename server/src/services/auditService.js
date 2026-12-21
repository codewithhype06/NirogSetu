import { AuditLog } from '../models/AuditLog.js';

const REDACTED_KEYS = new Set(['password', 'passwordHash', 'token', 'accessToken', 'secret', 'authorization']);

function sanitizeMetadata(input, depth = 0) {
  if (depth > 3 || input === null || input === undefined) return undefined;
  if (typeof input === 'string') return input.slice(0, 300);
  if (typeof input === 'number' || typeof input === 'boolean') return input;
  if (Array.isArray(input)) return input.slice(0, 20).map((item) => sanitizeMetadata(item, depth + 1));
  if (typeof input === 'object') {
    const out = {};
    for (const [key, value] of Object.entries(input)) {
      if (REDACTED_KEYS.has(key) || key.toLowerCase().includes('password')) continue;
      const sanitized = sanitizeMetadata(value, depth + 1);
      if (sanitized !== undefined) out[key] = sanitized;
    }
    return out;
  }
  return undefined;
}

export async function recordAudit({
  req,
  actor,
  actorRole,
  action,
  resourceType,
  resourceId = undefined,
  hospital = null,
  metadata = undefined,
}) {
  const user = actor || req?.authUser || null;
  return AuditLog.create({
    actor: user?._id || null,
    actorRole: actorRole || user?.role || 'system',
    action,
    resourceType,
    resourceId: resourceId ? String(resourceId) : undefined,
    hospital: hospital || user?.hospital || null,
    metadata: sanitizeMetadata(metadata),
    requestId: req?.requestId || req?.get?.('x-request-id'),
    ipAddress: req?.ip,
    userAgent: req?.get?.('user-agent'),
  });
}
