import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const departmentSchema = new mongoose.Schema(
  {
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
      immutable: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    head: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    floor: {
      type: String,
      trim: true,
      maxlength: 60,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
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

departmentSchema.index(
  { hospital: 1, name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);
departmentSchema.index({ hospital: 1, status: 1 });

export const Department =
  mongoose.models.Department || mongoose.model('Department', departmentSchema);
