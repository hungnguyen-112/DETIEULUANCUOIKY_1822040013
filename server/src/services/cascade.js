import { Assignment } from '../models/Assignment.js';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { Material } from '../models/Material.js';
import { MaterialProgress } from '../models/MaterialProgress.js';
import { Submission } from '../models/Submission.js';
import { removeFile } from '../utils/files.js';

// MongoDB không có ON DELETE CASCADE: dọn dữ liệu liên quan thủ công.

export async function deleteMaterials(filter) {
  const materials = await Material.find(filter);
  const ids = materials.map((m) => m._id);
  await Promise.all(materials.map((m) => removeFile(m.file?.storedName)));
  await MaterialProgress.deleteMany({ material: { $in: ids } });
  await Material.deleteMany({ _id: { $in: ids } });
}

export async function deleteAssignments(filter) {
  const assignments = await Assignment.find(filter);
  const ids = assignments.map((a) => a._id);
  const subs = await Submission.find({ assignment: { $in: ids } });
  await Promise.all(subs.map((s) => removeFile(s.file?.storedName)));
  await Submission.deleteMany({ assignment: { $in: ids } });
  await Assignment.deleteMany({ _id: { $in: ids } });
}

export async function deleteCourse(course) {
  await deleteMaterials({ course: course._id });
  await deleteAssignments({ course: course._id });
  await Enrollment.deleteMany({ course: course._id });
  await Course.deleteOne({ _id: course._id });
}

/** Xóa toàn bộ khóa học của một giảng viên (dùng khi cần dọn tài khoản). */
export async function deleteCoursesOf(teacherId) {
  const courses = await Course.find({ teacher: teacherId });
  for (const c of courses) await deleteCourse(c);
}
