import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

export const USER_ROLES = Object.freeze([
  'patient',
  'doctor',
  'lab',
  'hospital_admin',
  'super_admin',
]);

export const USER_STATUSES = Object.freeze([
  'active',
  'inactive',
  'pending',
  'locked',
]);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
      minlength: 60,
      maxlength: 100,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      required: true,
    },
    status: {
      type: String,
      enum: USER_STATUSES,
      default: 'active',
      required: true,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      default: null,
      required() {
        return ['doctor', 'lab', 'hospital_admin'].includes(this.role);
      },
    },
    sessionVersion: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      select: false,
    },
  },
  commonSchemaOptions
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ hospital: 1, role: 1, status: 1 });

export const User = mongoose.models.User || mongoose.model('User', userSchema);
