import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      immutable: true,
    },
    actorRole: {
      type: String,
      enum: ['patient', 'doctor', 'lab', 'hospital_admin', 'super_admin', 'system'],
      required: true,
      immutable: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
      immutable: true,
    },
    resourceType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      immutable: true,
    },
    resourceId: {
      type: String,
      trim: true,
      maxlength: 100,
      immutable: true,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      default: null,
      immutable: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined,
      immutable: true,
    },
    requestId: {
      type: String,
      trim: true,
      maxlength: 120,
      immutable: true,
    },
    ipAddress: {
      type: String,
      trim: true,
      maxlength: 64,
      immutable: true,
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 500,
      immutable: true,
    },
  },
  { ...commonSchemaOptions, timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ hospital: 1, createdAt: -1 });
auditLogSchema.index({ resourceType: 1, resourceId: 1, createdAt: -1 });

export const AuditLog =
  mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
