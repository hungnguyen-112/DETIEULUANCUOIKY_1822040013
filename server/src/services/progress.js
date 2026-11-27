import { Assignment } from '../models/Assignment.js';
import { Material } from '../models/Material.js';
import { MaterialProgress } from '../models/MaterialProgress.js';
import { Submission } from '../models/Submission.js';

/**
 * Tiến trình = (tài liệu đã học + bài tập đã nộp) / (tổng tài liệu + tổng bài tập).
 * Trả về Map: studentId(string) -> { completed, total, percent }.
 */
export async function progressForStudents(courseId, studentIds) {
  const [materialIds, assignmentIds] = await Promise.all([
    Material.find({ course: courseId }).distinct('_id'),
    Assignment.find({ course: courseId }).distinct('_id'),
  ]);
  const total = materialIds.length + assignmentIds.length;

  const [done, subs] = await Promise.all([
    MaterialProgress.find({ material: { $in: materialIds }, student: { $in: studentIds } }).select('student'),
    Submission.find({ assignment: { $in: assignmentIds }, student: { $in: studentIds } }).select('student'),
  ]);

  const counts = new Map(studentIds.map((id) => [String(id), 0]));
  for (const d of [...done, ...subs]) counts.set(String(d.student), (counts.get(String(d.student)) || 0) + 1);

  const result = new Map();
  for (const [id, completed] of counts) {
    result.set(id, { completed, total, percent: total ? Math.round((completed / total) * 100) : 0 });
  }
  return result;
}
