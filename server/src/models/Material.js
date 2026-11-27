import mongoose from 'mongoose';

export const MATERIAL_TYPES = ['pdf', 'file', 'video', 'reading'];

const materialSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: [true, 'Tiêu đề là bắt buộc'], trim: true, maxlength: 200 },
    type: { type: String, enum: MATERIAL_TYPES, required: true },
    url: { type: String, trim: true },
    content: { type: String, maxlength: 50000 },
    file: {
      originalName: String,
      storedName: String,
    },
  },
  { timestamps: true },
);

export const Material = mongoose.model('Material', materialSchema);
