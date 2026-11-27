import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Tên danh mục là bắt buộc'], trim: true, maxlength: 100 },
  // Khóa chuẩn hóa (chữ thường) để tên danh mục là duy nhất không phân biệt hoa/thường.
  nameKey: { type: String, unique: true, select: false },
  description: { type: String, trim: true, maxlength: 500, default: '' },
});

categorySchema.pre('validate', function () {
  if (this.name) this.nameKey = this.name.trim().toLowerCase();
});

categorySchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    delete ret._id;
    delete ret.nameKey;
    return ret;
  },
});

export const Category = mongoose.model('Category', categorySchema);
