import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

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

const healthDocumentSchema = new mongoose.Schema(
  {
    patient: {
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
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    category: {
      type: String,
      trim: true,
      maxlength: 100,
      default: 'Uploaded Medical Documents',
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    source: {
      type: String,
      trim: true,
      maxlength: 100,
      default: 'Patient Upload',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    fileStorage: {
      type: fileStorageSchema,
      default: null,
    },
  },
  commonSchemaOptions
);

healthDocumentSchema.index({ patient: 1, date: -1, createdAt: -1 });

export const HealthDocument =
  mongoose.models.HealthDocument ||
  mongoose.model('HealthDocument', healthDocumentSchema);
