import mongoose from 'mongoose';

const progressSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    material: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true },
  },
  { timestamps: true },
);
progressSchema.index({ student: 1, material: 1 }, { unique: true });

export const MaterialProgress = mongoose.model('MaterialProgress', progressSchema);
