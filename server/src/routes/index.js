import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import * as admin from '../controllers/adminController.js';
import * as assignments from '../controllers/assignmentController.js';
import * as auth from '../controllers/authController.js';
import * as courses from '../controllers/courseController.js';
import * as materials from '../controllers/materialController.js';
import { authorize, protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { ApiError } from '../utils/ApiError.js';
import { isObjectId } from '../utils/validate.js';

const router = Router();

// Mọi tham số :id phải là ObjectId hợp lệ, nếu không trả 404 thay vì lỗi cast.
router.param('id', (_req, _res, next, value) =>
  isObjectId(value) ? next() : next(new ApiError(404, 'Không tìm thấy tài nguyên')),
);

const teacher = authorize('teacher');
const student = authorize('student');
const adminOnly = authorize('admin');

// ---------- Auth ----------
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
  message: { error: 'Quá nhiều lần thử đăng nhập, vui lòng thử lại sau' },
});
router.post('/auth/register', loginLimiter, auth.register);
router.post('/auth/login', loginLimiter, auth.login);
router.get('/auth/me', protect, auth.me);
router.post('/auth/change-password', protect, auth.changePassword);

// ---------- Khóa học ----------
router.get('/courses', protect, courses.listCourses);
router.post('/courses', protect, teacher, courses.createCourse);
router.get('/courses/:id', protect, courses.getCourse);
router.put('/courses/:id', protect, teacher, courses.updateCourse);
router.delete('/courses/:id', protect, authorize('teacher', 'admin'), courses.removeCourse);
router.post('/courses/:id/enroll', protect, student, courses.enroll);
router.delete('/courses/:id/enroll', protect, student, courses.unenroll);
router.get('/courses/:id/students', protect, authorize('teacher', 'admin'), courses.listStudents);
router.get('/courses/:id/progress', protect, courses.courseProgress);

// ---------- Tài liệu ----------
router.get('/courses/:id/materials', protect, materials.listMaterials);
router.post('/courses/:id/materials', protect, teacher, upload, materials.createMaterial);
router.put('/materials/:id', protect, teacher, materials.updateMaterial);
router.delete('/materials/:id', protect, teacher, materials.removeMaterial);
router.get('/materials/:id/download', protect, materials.downloadMaterial);
router.put('/materials/:id/progress', protect, student, materials.setProgress);

// ---------- Bài tập & chấm điểm ----------
router.get('/courses/:id/assignments', protect, assignments.listAssignments);
router.post('/courses/:id/assignments', protect, teacher, assignments.createAssignment);
router.put('/assignments/:id', protect, teacher, assignments.updateAssignment);
router.delete('/assignments/:id', protect, teacher, assignments.removeAssignment);
router.post('/assignments/:id/submit', protect, student, upload, assignments.submit);
router.get('/assignments/:id/submissions', protect, authorize('teacher', 'admin'), assignments.listSubmissions);
router.put('/submissions/:id/grade', protect, teacher, assignments.grade);
router.get('/submissions/:id/download', protect, assignments.downloadSubmission);
router.get('/my/grades', protect, student, assignments.myGrades);

// ---------- Danh mục ----------
router.get('/categories', protect, admin.listCategories);
router.post('/categories', protect, adminOnly, admin.createCategory);
router.put('/categories/:id', protect, adminOnly, admin.updateCategory);
router.delete('/categories/:id', protect, adminOnly, admin.removeCategory);

// ---------- Quản trị ----------
router.get('/admin/users', protect, adminOnly, admin.listUsers);
router.put('/admin/users/:id/status', protect, adminOnly, admin.setStatus);
router.put('/admin/users/:id/role', protect, adminOnly, admin.setRole);
router.delete('/admin/users/:id', protect, adminOnly, admin.removeUser);
router.get('/admin/stats', protect, adminOnly, admin.stats);

export default router;
