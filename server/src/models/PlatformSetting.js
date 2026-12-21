import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const platformSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      required: true,
      immutable: true,
    },
    platformName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'NirogSetu Health Cloud',
    },
    supportEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      default: 'support@nirogsetu.demo',
    },
    defaultSlotMinutes: {
      type: Number,
      min: 5,
      max: 120,
      default: 15,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    allowSelfRegistration: {
      type: Boolean,
      default: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  commonSchemaOptions
);

platformSettingSchema.index({ key: 1 }, { unique: true });

export const PlatformSetting =
  mongoose.models.PlatformSetting ||
  mongoose.model('PlatformSetting', platformSettingSchema);
