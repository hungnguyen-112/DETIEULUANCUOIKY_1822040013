import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { ApiError } from '../utils/ApiError.js';

export async function loadCourse(id) {
  const course = await Course.findById(id);
  if (!course) throw new ApiError(404, 'Không tìm thấy khóa học');
  return course;
}

/** Vai trò của user đối với khóa học: 'admin' | 'owner' | 'student' | null. */
export async function courseRole(user, course) {
  if (user.role === 'admin') return 'admin';
  if (user.role === 'teacher') return course.teacher.equals(user._id) ? 'owner' : null;
  const enrolled = await Enrollment.exists({ course: course._id, student: user._id });
  return enrolled ? 'student' : null;
}

/** Xem nội dung khóa học: admin, giảng viên chủ khóa, hoặc sinh viên đã ghi danh. */
export async function requireView(user, course) {
  const role = await courseRole(user, course);
  if (!role) throw new ApiError(403, 'Bạn không có quyền truy cập khóa học này');
  return role;
}

/** Quản lý nội dung (tài liệu, bài tập, chấm điểm): chỉ giảng viên chủ khóa. */
export function requireOwner(user, course) {
  if (user.role !== 'teacher' || !course.teacher.equals(user._id)) {
    throw new ApiError(403, 'Chỉ giảng viên của khóa học mới có quyền này');
  }
}
