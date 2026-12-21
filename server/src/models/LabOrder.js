import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

export const LAB_ORDER_STATUSES = Object.freeze([
  'requested',
  'sample_collected',
  'in_processing',
  'verified',
  'report_uploaded',
  'cancelled',
]);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: LAB_ORDER_STATUSES, required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    note: { type: String, trim: true, maxlength: 300 },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const labOrderSchema = new mongoose.Schema(
  {
    orderCode: {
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
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    doctor: {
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
    testCatalog: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LabTestCatalog',
      default: null,
    },
    testName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    category: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    requestDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    priority: {
      type: String,
      enum: ['routine', 'urgent'],
      default: 'routine',
      required: true,
    },
    status: {
      type: String,
      enum: LAB_ORDER_STATUSES,
      default: 'requested',
      required: true,
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    sampleId: {
      type: String,
      trim: true,
      maxlength: 40,
      default: null,
    },
    sampleCollectedAt: {
      type: Date,
      default: null,
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  commonSchemaOptions
);

labOrderSchema.index({ orderCode: 1 }, { unique: true });
labOrderSchema.index({ hospital: 1, status: 1, requestDate: -1 });
labOrderSchema.index({ patient: 1, requestDate: -1 });
labOrderSchema.index({ doctor: 1, requestDate: -1 });

export const LabOrder =
  mongoose.models.LabOrder || mongoose.model('LabOrder', labOrderSchema);
