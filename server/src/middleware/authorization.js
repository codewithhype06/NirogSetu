import { AppError } from './errorHandler.js';
import { AuditLog } from '../models/AuditLog.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { USER_ROLES } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function requireAuthenticatedUser(req) {
  if (!req.authUser) {
    throw new AppError('Authentication required', 401);
  }
  return req.authUser;
}

export function requireActiveAccount(req, _res, next) {
  try {
    const user = requireAuthenticatedUser(req);
    if (user.status !== 'active') {
      throw new AppError('Active account required', 403);
    }
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRoles(...roles) {
  if (!roles.length || roles.some((role) => !USER_ROLES.includes(role))) {
    throw new TypeError('requireRoles must be configured with valid user roles');
  }

  return function roleAuthorization(req, _res, next) {
    try {
      const user = requireAuthenticatedUser(req);
      if (user.status !== 'active') {
        throw new AppError('Active account required', 403);
      }
      if (!roles.includes(user.role)) {
        throw new AppError('You are not authorized to access this resource', 403);
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function requireHospitalScope({ param = 'hospitalId' } = {}) {
  return function hospitalScope(req, _res, next) {
    try {
      const user = requireAuthenticatedUser(req);
      if (user.status !== 'active') {
        throw new AppError('Active account required', 403);
      }
      if (user.role === 'superadmin') {
        if (req.params[param]) req.hospitalId = req.params[param];
        return next();
      }
      if (!user.hospital) {
        throw new AppError('Hospital access is not assigned to this account', 403);
      }

      const requestedHospital = req.params[param];
      const userHospital = user.hospital.toString();
      if (requestedHospital && requestedHospital !== userHospital) {
        throw new AppError('You are not authorized to access this hospital', 403);
      }

      req.hospitalId = userHospital;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

export function requirePatientOwnership({ param = 'patientId' } = {}) {
  return asyncHandler(async (req, _res, next) => {
    const user = requireAuthenticatedUser(req);
    if (user.status !== 'active') {
      throw new AppError('Active account required', 403);
    }
    if (user.role !== 'patient') {
      throw new AppError('Patient ownership is required', 403);
    }

    const resourcePatientId = req.params[param];
    if (!resourcePatientId) {
      throw new AppError('Patient identifier is required', 400);
    }

    let ownsResource = resourcePatientId === user._id.toString();
    if (!ownsResource) {
      ownsResource = Boolean(
        await PatientProfile.exists({
          _id: resourcePatientId,
          user: user._id,
        })
      );
    }
    if (!ownsResource) {
      throw new AppError('You are not authorized to access this patient', 403);
    }

    req.patientId = user._id;
    next();
  });
}

export function requireAuditedSuperAdmin({
  action = 'superadmin.access',
  resourceType = 'route',
} = {}) {
  if (
    typeof action !== 'string' ||
    action.length < 3 ||
    action.length > 120 ||
    typeof resourceType !== 'string' ||
    !resourceType.length ||
    resourceType.length > 80
  ) {
    throw new TypeError('Invalid Super Admin audit configuration');
  }

  return asyncHandler(async (req, _res, next) => {
    const user = requireAuthenticatedUser(req);
    if (user.status !== 'active') {
      throw new AppError('Active account required', 403);
    }
    if (user.role !== 'superadmin') {
      throw new AppError('Super Admin access is required', 403);
    }

    await AuditLog.create({
      actor: user._id,
      actorRole: user.role,
      action,
      resourceType,
      resourceId: req.params.id,
      hospital: req.params.hospitalId || user.hospital || null,
      requestId: req.get('x-request-id'),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    next();
  });
}
