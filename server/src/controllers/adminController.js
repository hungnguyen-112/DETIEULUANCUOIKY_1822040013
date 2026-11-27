import { Assignment } from '../models/Assignment.js';
import { Category } from '../models/Category.js';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { Submission } from '../models/Submission.js';
import { ROLES, User } from '../models/User.js';
import { deleteCoursesOf } from '../services/cascade.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { booleanFrom, escapeRegex, oneOf, text } from '../utils/validate.js';

export const listUsers = asyncHandler(async (req, res) => {
  const { q, role } = req.query;
  const filter = {};
  if (typeof role === 'string' && role) filter.role = oneOf(role, ROLES, 'Vai trò');
  if (typeof q === 'string' && q.trim()) {
    const re = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ name: re }, { email: re }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json({ users });
});

async function loadTarget(req) {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Không tìm thấy người dùng');
  if (user._id.equals(req.user._id)) throw new ApiError(400, 'Bạn không thể thay đổi chính tài khoản của mình');
  return user;
}

export const setStatus = asyncHandler(async (req, res) => {
  const user = await loadTarget(req);
  const isActive = booleanFrom(req.body.isActive);
  if (isActive === undefined) throw new ApiError(400, 'isActive phải là true hoặc false');
  user.isActive = isActive;
  await user.save();
  res.json({ user });
});

export const setRole = asyncHandler(async (req, res) => {
  const user = await loadTarget(req);
  user.role = oneOf(req.body.role, ROLES, 'Vai trò');
  await user.save();
  res.json({ user });
});

export const removeUser = asyncHandler(async (req, res) => {
  const user = await loadTarget(req);
  await deleteCoursesOf(user._id);
  await Enrollment.deleteMany({ student: user._id });
  await Submission.deleteMany({ student: user._id });
  await User.deleteOne({ _id: user._id });
  res.json({ message: 'Đã xóa người dùng' });
});

export const stats = asyncHandler(async (_req, res) => {
  const [admins, teachers, students, courses, enrollments, assignments, submissions] = await Promise.all([
    User.countDocuments({ role: 'admin' }),
    User.countDocuments({ role: 'teacher' }),
    User.countDocuments({ role: 'student' }),
    Course.countDocuments(),
    Enrollment.countDocuments(),
    Assignment.countDocuments(),
    Submission.countDocuments(),
  ]);
  res.json({ stats: { users: { admin: admins, teacher: teachers, student: students, total: admins + teachers + students }, courses, enrollments, assignments, submissions } });
});

// ---- Danh mục ----
export const listCategories = asyncHandler(async (_req, res) => {
  res.json({ categories: await Category.find().sort({ name: 1 }) });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create({
    name: text(req.body.name, 'Tên danh mục', { max: 100 }),
    description: text(req.body.description, 'Mô tả', { max: 500, required: false }) ?? '',
  });
  res.status(201).json({ category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Không tìm thấy danh mục');
  if (req.body.name !== undefined) category.name = text(req.body.name, 'Tên danh mục', { max: 100 });
  if (req.body.description !== undefined) category.description = text(req.body.description, 'Mô tả', { max: 500, required: false }) ?? '';
  await category.save();
  res.json({ category });
});

export const removeCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Không tìm thấy danh mục');
  await Course.updateMany({ category: category._id }, { $set: { category: null } });
  await Category.deleteOne({ _id: category._id });
  res.json({ message: 'Đã xóa danh mục' });
});
