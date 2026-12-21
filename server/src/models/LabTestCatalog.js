import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const labTestCatalogSchema = new mongoose.Schema(
  {
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
      immutable: true,
    },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    price: {
      type: Number,
      min: 0,
      max: 1000000,
      default: 0,
    },
    turnaround: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '24 hrs',
    },
    fastingRequired: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      required: true,
    },
  },
  commonSchemaOptions
);

labTestCatalogSchema.index({ hospital: 1, code: 1 }, { unique: true });
labTestCatalogSchema.index({ hospital: 1, status: 1, category: 1 });

export const LabTestCatalog =
  mongoose.models.LabTestCatalog ||
  mongoose.model('LabTestCatalog', labTestCatalogSchema);
