import mongoose from 'mongoose';

const tokenCounterSchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    seq: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

tokenCounterSchema.index({ doctor: 1, date: 1 }, { unique: true });

export const TokenCounter =
  mongoose.models.TokenCounter || mongoose.model('TokenCounter', tokenCounterSchema);
