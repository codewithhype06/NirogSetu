import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

export const WORKING_DAYS = Object.freeze(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);

const availabilitySchema = new mongoose.Schema(
  {
    workingDays: {
      type: [String],
      enum: WORKING_DAYS,
      default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    },
    startTime: {
      type: String,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
      default: '09:30',
    },
    endTime: {
      type: String,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
      default: '17:00',
    },
    slotDuration: {
      type: Number,
      min: 5,
      max: 120,
      default: 15,
    },
    breakStart: {
      type: String,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
      default: '13:00',
    },
    breakEnd: {
      type: String,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
      default: '14:00',
    },
    dailyCapacity: {
      type: Number,
      min: 1,
      max: 200,
      default: 30,
    },
    unavailableDates: {
      type: [String],
      default: [],
    },
    blockedSlots: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const doctorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
      immutable: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    licenseNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 3,
      maxlength: 80,
    },
    specialty: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    qualifications: {
      type: [String],
      default: [],
      validate: {
        validator(values) {
          return values.length <= 20 && values.every((value) => value.length <= 120);
        },
        message: 'Qualifications exceed the allowed count or length',
      },
    },
    experience: {
      type: Number,
      min: 0,
      max: 80,
      default: 0,
    },
    fee: {
      type: Number,
      min: 0,
      max: 100000,
      default: 500,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 32,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    availability: {
      type: availabilitySchema,
      default: () => ({}),
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      required: true,
    },
  },
  commonSchemaOptions
);

doctorProfileSchema.index({ user: 1 }, { unique: true });
doctorProfileSchema.index({ hospital: 1, licenseNumber: 1 }, { unique: true });
doctorProfileSchema.index({ hospital: 1, department: 1, verificationStatus: 1 });
doctorProfileSchema.index({ hospital: 1, specialty: 1, status: 1 });

export const DoctorProfile =
  mongoose.models.DoctorProfile ||
  mongoose.model('DoctorProfile', doctorProfileSchema);
