import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const hospitalSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      maxlength: 100,
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      maxlength: 254,
    },
    contactPhone: {
      type: String,
      trim: true,
      maxlength: 32,
    },
    beds: {
      type: Number,
      min: 0,
      max: 50000,
      default: 0,
    },
    address: {
      line1: { type: String, trim: true, maxlength: 160 },
      line2: { type: String, trim: true, maxlength: 160 },
      city: { type: String, trim: true, maxlength: 100 },
      state: { type: String, trim: true, maxlength: 100 },
      postalCode: { type: String, trim: true, maxlength: 20 },
      country: { type: String, trim: true, maxlength: 100 },
    },
    settings: {
      defaultSlotMinutes: { type: Number, min: 5, max: 120, default: 15 },
      allowOnlineBooking: { type: Boolean, default: true },
      maxDailyAppointmentsPerDoctor: { type: Number, min: 1, max: 200, default: 40 },
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
      required: true,
    },
  },
  commonSchemaOptions
);

hospitalSchema.index({ slug: 1 }, { unique: true });
hospitalSchema.index({ code: 1 }, { unique: true, sparse: true });
hospitalSchema.index({ status: 1, name: 1 });

export const Hospital =
  mongoose.models.Hospital || mongoose.model('Hospital', hospitalSchema);
