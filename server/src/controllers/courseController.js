import { Category } from '../models/Category.js';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { courseRole, loadCourse, requireOwner, requireView } from '../services/access.js';
import { deleteCourse } from '../services/cascade.js';
import { progressForStudents } from '../services/progress.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, isObjectId, oneOf, text } from '../utils/validate.js';

const populate = [
  { path: 'category', select: 'name' },
  { path: 'teacher', select: 'name email' },
];

async function checkCategory(value) {
  if (value === undefined || value === null || value === '') return null;
  if (!isObjectId(String(value)) || !(await Category.exists({ _id: value }))) {
    throw new ApiError(400, 'Danh mục không tồn tại');
  }
  return value;
}

async function enrollmentCounts(courseIds) {
  const rows = await Enrollment.find({ course: { $in: courseIds } }).select('course');
  const counts = new Map();
  for (const r of rows) counts.set(String(r.course), (counts.get(String(r.course)) || 0) + 1);
  return counts;
}

export const listCourses = asyncHandler(async (req, res) => {
  const { scope, q, category } = req.query;
  const user = req.user;
  const filter = {};
  const mine = scope === 'mine';

  let enrolledIds = [];
  if (user.role === 'student') enrolledIds = await Enrollment.find({ student: user._id }).distinct('course');

  if (mine) {
    if (user.role === 'teacher') filter.teacher = user._id;
    else if (user.role === 'student') filter._id = { $in: enrolledIds };
  } else if (user.role === 'student') {
    filter.$or = [{ status: 'open' }, { _id: { $in: enrolledIds } }];
  } else if (user.role === 'teacher') {
    filter.$or = [{ status: 'open' }, { teacher: user._id }];
  }

  const and = [];
  if (typeof q === 'string' && q.trim()) {
    const re = new RegExp(escapeRegex(q.trim()), 'i');
    and.push({ $or: [{ title: re }, { description: re }] });
  }
  if (typeof category === 'string' && category) {
    if (!isObjectId(category)) throw new ApiError(400, 'Danh mục không hợp lệ');
    and.push({ category });
  }
  if (and.length) filter.$and = and;

  const courses = await Course.find(filter).sort({ createdAt: -1 }).populate(populate);
  const counts = await enrollmentCounts(courses.map((c) => c._id));
  const enrolledSet = new Set(enrolledIds.map(String));

  const items = [];
  for (const c of courses) {
    const item = { ...c.toJSON(), enrollmentCount: counts.get(String(c._id)) || 0 };
    if (user.role === 'student') {
      item.enrolled = enrolledSet.has(String(c._id));
      if (item.enrolled) {
        const p = await progressForStudents(c._id, [user._id]);
        item.progress = p.get(String(user._id));
      }
    }
    items.push(item);
  }
  res.json({ courses: items });
});

export const getCourse = asyncHandler(async (req, res) => {
  const course = await loadCourse(req.params.id);
  const role = await courseRole(req.user, course);
  // Khóa đã đóng chỉ người có liên quan mới xem được.
  if (!role && course.status !== 'open') throw new ApiError(403, 'Bạn không có quyền truy cập khóa học này');
  await course.populate(populate);
  const counts = await enrollmentCounts([course._id]);
  res.json({
    course: { ...course.toJSON(), enrollmentCount: counts.get(String(course._id)) || 0, enrolled: role === 'student', role },
  });
});

export const createCourse = asyncHandler(async (req, res) => {
  const course = await Course.create({
    title: text(req.body.title, 'Tên khóa học'),
    description: text(req.body.description, 'Mô tả', { max: 5000, required: false }) ?? '',
    category: await checkCategory(req.body.category),
    teacher: req.user._id,
    status: req.body.status ? oneOf(req.body.status, ['open', 'closed'], 'Trạng thái') : 'open',
  });
  await course.populate(populate);
  res.status(201).json({ course });
});

export const updateCourse = asyncHandler(async (req, res) => {
  const course = await loadCourse(req.params.id);
  requireOwner(req.user, course);
  const b = req.body;
  if (b.title !== undefined) course.title = text(b.title, 'Tên khóa học');
  if (b.description !== undefined) course.description = text(b.description, 'Mô tả', { max: 5000, required: false }) ?? '';
  if (b.category !== undefined) course.category = await checkCategory(b.category);
  if (b.status !== undefined) course.status = oneOf(b.status, ['open', 'closed'], 'Trạng thái');
  await course.save();
  await course.populate(populate);
  res.json({ course });
});

export const removeCourse = asyncHandler(async (req, res) => {
  const course = await loadCourse(req.params.id);
  if (req.user.role !== 'admin') requireOwner(req.user, course);
  await deleteCourse(course);
  res.json({ message: 'Đã xóa khóa học' });
});

export const enroll = asyncHandler(async (req, res) => {
  const course = await loadCourse(req.params.id);
  if (course.status !== 'open') throw new ApiError(400, 'Khóa học đã đóng ghi danh');
  await Enrollment.create({ course: course._id, student: req.user._id });
  res.status(201).json({ message: 'Ghi danh thành công' });
});

export const unenroll = asyncHandler(async (req, res) => {
  const course = await loadCourse(req.params.id);
  const { deletedCount } = await Enrollment.deleteOne({ course: course._id, student: req.user._id });
  if (!deletedCount) throw new ApiError(404, 'Bạn chưa ghi danh khóa học này');
  res.json({ message: 'Đã hủy ghi danh' });
});

export const listStudents = asyncHandler(async (req, res) => {
  const course = await loadCourse(req.params.id);
  if (req.user.role !== 'admin') requireOwner(req.user, course);
  const rows = await Enrollment.find({ course: course._id }).sort({ createdAt: 1 }).populate('student', 'name email isActive');
  const ids = rows.map((r) => r.student._id);
  const progress = await progressForStudents(course._id, ids);
  res.json({
    students: rows.map((r) => ({
      ...r.student.toJSON(),
      enrolledAt: r.createdAt,
      progress: progress.get(String(r.student._id)),
    })),
  });
});

export const courseProgress = asyncHandler(async (req, res) => {
  const course = await loadCourse(req.params.id);
  const role = await requireView(req.user, course);
  if (role === 'student') {
    const p = await progressForStudents(course._id, [req.user._id]);
    return res.json({ progress: p.get(String(req.user._id)) });
  }
  const ids = await Enrollment.find({ course: course._id }).distinct('student');
  const p = await progressForStudents(course._id, ids);
  res.json({ progress: Object.fromEntries(p) });
});
