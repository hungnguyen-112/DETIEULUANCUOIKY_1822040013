import mongoose from 'mongoose';

const assignmentSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: [true, 'Tiêu đề bài tập là bắt buộc'], trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    dueDate: { type: Date, default: null },
    maxScore: { type: Number, default: 10, min: [1, 'Điểm tối đa phải lớn hơn 0'], max: 1000 },
  },
  { timestamps: true },
);

export const Assignment = mongoose.model('Assignment', assignmentSchema);
