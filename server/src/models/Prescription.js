import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const medicineSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 160 },
    dosage: { type: String, required: true, trim: true, maxlength: 120 },
    frequency: { type: String, trim: true, maxlength: 120, default: 'As directed' },
    duration: { type: String, required: true, trim: true, maxlength: 120 },
    instructions: { type: String, trim: true, maxlength: 400, default: '' },
  },
  { _id: false }
);

const prescriptionSchema = new mongoose.Schema(
  {
    prescriptionCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
      immutable: true,
    },
    consultation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Consultation',
      default: null,
    },
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      default: null,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    doctorQualification: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    department: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    diagnosis: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    medicines: {
      type: [medicineSchema],
      validate: {
        validator(values) {
          return Array.isArray(values) && values.length >= 1 && values.length <= 30;
        },
        message: 'A prescription must contain between 1 and 30 medicines',
      },
      required: true,
    },
    advice: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    nextVisitDate: {
      type: String,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'cancelled'],
      default: 'active',
      required: true,
    },
  },
  commonSchemaOptions
);

prescriptionSchema.index({ prescriptionCode: 1 }, { unique: true });
prescriptionSchema.index({ patient: 1, date: -1, createdAt: -1 });
prescriptionSchema.index({ doctor: 1, date: -1, createdAt: -1 });
prescriptionSchema.index({ hospital: 1, date: -1 });

export const Prescription =
  mongoose.models.Prescription || mongoose.model('Prescription', prescriptionSchema);
