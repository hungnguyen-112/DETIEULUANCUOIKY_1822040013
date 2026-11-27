import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Tên khóa học là bắt buộc'], trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
  },
  { timestamps: true },
);

export const Course = mongoose.model('Course', courseSchema);
