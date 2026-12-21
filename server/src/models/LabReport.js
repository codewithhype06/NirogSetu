import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const metricSchema = new mongoose.Schema(
  {
    parameter: { type: String, required: true, trim: true, maxlength: 120 },
    value: { type: String, required: true, trim: true, maxlength: 80 },
    range: { type: String, trim: true, maxlength: 120, default: '' },
    flag: {
      type: String,
      enum: ['Normal', 'Low', 'High', 'Borderline', 'Critical'],
      default: 'Normal',
    },
  },
  { _id: false }
);

const fileStorageSchema = new mongoose.Schema(
  {
    storageKey: { type: String, required: true, select: false },
    originalName: { type: String, required: true, maxlength: 160 },
    mimeType: { type: String, required: true, maxlength: 80 },
    sizeBytes: { type: Number, required: true, min: 1 },
    sha256: { type: String, required: true, select: false },
  },
  { _id: false }
);

const labReportSchema = new mongoose.Schema(
  {
    reportCode: {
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
    labOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LabOrder',
      default: null,
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    testName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    testDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    verificationStatus: {
      type: String,
      enum: ['pending_signoff', 'verified'],
      default: 'pending_signoff',
      required: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    summaryNotes: {
      type: String,
      trim: true,
      maxlength: 3000,
    },
    metrics: {
      type: [metricSchema],
      default: [],
    },
    fileStorage: {
      type: fileStorageSchema,
      default: null,
    },
    status: {
      type: String,
      enum: ['available', 'archived'],
      default: 'available',
      required: true,
    },
  },
  commonSchemaOptions
);

labReportSchema.index({ reportCode: 1 }, { unique: true });
labReportSchema.index({ hospital: 1, testDate: -1 });
labReportSchema.index({ patient: 1, testDate: -1, createdAt: -1 });
labReportSchema.index({ doctor: 1, testDate: -1 });
labReportSchema.index({ labOrder: 1 });

export const LabReport =
  mongoose.models.LabReport || mongoose.model('LabReport', labReportSchema);
