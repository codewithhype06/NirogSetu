import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const reminderSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 160 },
    time: { type: String, trim: true, maxlength: 40, default: '09:00 AM' },
    takenToday: { type: Boolean, default: false },
    lastTakenDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
  },
  { _id: true }
);

const followUpSchema = new mongoose.Schema(
  {
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
      immutable: true,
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
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    followUpDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    status: {
      type: String,
      enum: ['upcoming', 'completed', 'missed', 'cancelled'],
      default: 'upcoming',
      required: true,
    },
    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    careInstructions: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    recoveryNotes: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    reminders: {
      type: [reminderSchema],
      default: [],
    },
  },
  commonSchemaOptions
);

followUpSchema.index({ patient: 1, followUpDate: 1 });
followUpSchema.index({ doctor: 1, followUpDate: 1 });
followUpSchema.index({ hospital: 1, status: 1, followUpDate: 1 });

export const FollowUp =
  mongoose.models.FollowUp || mongoose.model('FollowUp', followUpSchema);
