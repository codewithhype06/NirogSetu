import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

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
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      required: true,
    },
  },
  commonSchemaOptions
);

doctorProfileSchema.index({ user: 1 }, { unique: true });
doctorProfileSchema.index({ hospital: 1, licenseNumber: 1 }, { unique: true });
doctorProfileSchema.index({ hospital: 1, department: 1, verificationStatus: 1 });

export const DoctorProfile =
  mongoose.models.DoctorProfile ||
  mongoose.model('DoctorProfile', doctorProfileSchema);
