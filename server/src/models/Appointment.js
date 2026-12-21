import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

export const APPOINTMENT_STATUSES = Object.freeze([
  'pending',
  'confirmed',
  'completed',
  'cancelled',
  'rejected',
]);

export const QUEUE_STATUSES = Object.freeze([
  'scheduled',
  'waiting',
  'in_consultation',
  'completed',
  'skipped',
  'no_show',
  'cancelled',
]);

const appointmentSchema = new mongoose.Schema(
  {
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
    departmentName: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    doctorProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DoctorProfile',
      required: true,
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    patientProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PatientProfile',
      default: null,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    time: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
    slotKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    tokenSequence: {
      type: Number,
      required: true,
      min: 1,
    },
    tokenNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
    status: {
      type: String,
      enum: APPOINTMENT_STATUSES,
      default: 'confirmed',
      required: true,
    },
    queueStatus: {
      type: String,
      enum: QUEUE_STATUSES,
      default: 'waiting',
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: 'OPD Consultation',
    },
    skipReason: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    fee: {
      type: Number,
      min: 0,
      max: 100000,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  commonSchemaOptions
);

appointmentSchema.index(
  { doctor: 1, date: 1, slotKey: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['pending', 'confirmed'] } },
  }
);
appointmentSchema.index(
  { doctor: 1, date: 1, tokenSequence: 1 },
  { unique: true }
);
appointmentSchema.index({ hospital: 1, date: 1, status: 1 });
appointmentSchema.index({ patient: 1, date: -1, createdAt: -1 });
appointmentSchema.index({ doctor: 1, date: 1, queueStatus: 1 });

export const Appointment =
  mongoose.models.Appointment || mongoose.model('Appointment', appointmentSchema);
