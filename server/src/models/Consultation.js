import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const consultationSchema = new mongoose.Schema(
  {
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
      immutable: true,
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
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    department: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    chiefComplaint: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 500,
    },
    symptoms: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    observations: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    diagnosis: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    instructions: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    followUpDate: {
      type: String,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    status: {
      type: String,
      enum: ['draft', 'completed', 'amended'],
      default: 'completed',
      required: true,
    },
  },
  commonSchemaOptions
);

consultationSchema.index({ hospital: 1, date: -1 });
consultationSchema.index({ patient: 1, date: -1, createdAt: -1 });
consultationSchema.index({ doctor: 1, date: -1, createdAt: -1 });
consultationSchema.index({ appointment: 1 }, { unique: true, sparse: true });

export const Consultation =
  mongoose.models.Consultation || mongoose.model('Consultation', consultationSchema);
