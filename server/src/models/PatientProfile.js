import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const patientProfileSchema = new mongoose.Schema(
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
      default: null,
    },
    dateOfBirth: {
      type: Date,
      validate: {
        validator(value) {
          return !value || value <= new Date();
        },
        message: 'Date of birth cannot be in the future',
      },
    },
    gender: {
      type: String,
      enum: ['female', 'male', 'non_binary', 'other', 'prefer_not_to_say'],
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 32,
    },
    address: {
      line1: { type: String, trim: true, maxlength: 160 },
      line2: { type: String, trim: true, maxlength: 160 },
      city: { type: String, trim: true, maxlength: 100 },
      state: { type: String, trim: true, maxlength: 100 },
      postalCode: { type: String, trim: true, maxlength: 20 },
      country: { type: String, trim: true, maxlength: 100 },
    },
  },
  commonSchemaOptions
);

patientProfileSchema.index({ user: 1 }, { unique: true });
patientProfileSchema.index({ hospital: 1, createdAt: -1 });

export const PatientProfile =
  mongoose.models.PatientProfile ||
  mongoose.model('PatientProfile', patientProfileSchema);
