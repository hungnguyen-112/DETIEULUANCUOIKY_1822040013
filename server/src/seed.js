// Nạp dữ liệu mẫu: node src/seed.js  (hoặc npm run seed)
// CẢNH BÁO: xóa toàn bộ dữ liệu hiện có trong database đang cấu hình rồi tạo lại.
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { Assignment } from './models/Assignment.js';
import { Category } from './models/Category.js';
import { Course } from './models/Course.js';
import { Enrollment } from './models/Enrollment.js';
import { Material } from './models/Material.js';
import { MaterialProgress } from './models/MaterialProgress.js';
import { Submission } from './models/Submission.js';
import { User } from './models/User.js';

const day = 24 * 60 * 60 * 1000;

async function seed() {
  await connectDB();
  for (const M of [Submission, MaterialProgress, Assignment, Material, Enrollment, Course, Category, User]) {
    await M.deleteMany({});
    await M.init();
  }

  const [admin, gv1, gv2, sv1, sv2, sv3] = await User.create([
    { name: 'Quản trị viên', email: env.adminEmail, password: env.adminPassword, role: 'admin' },
    { name: 'Nguyễn Văn An', email: 'teacher1@lms.local', password: 'Teacher@123', role: 'teacher' },
    { name: 'Trần Thị Bình', email: 'teacher2@lms.local', password: 'Teacher@123', role: 'teacher' },
    { name: 'Lê Minh Châu', email: 'student1@lms.local', password: 'Student@123', role: 'student' },
    { name: 'Phạm Quốc Dũng', email: 'student2@lms.local', password: 'Student@123', role: 'student' },
    { name: 'Hoàng Thu Hà', email: 'student3@lms.local', password: 'Student@123', role: 'student' },
  ]);

  const [cntt, ngoaiNgu, kyNang] = await Category.create([
    { name: 'Công nghệ thông tin', description: 'Lập trình, cơ sở dữ liệu, web' },
    { name: 'Ngoại ngữ', description: 'Tiếng Anh và các ngôn ngữ khác' },
    { name: 'Kỹ năng mềm', description: 'Giao tiếp, làm việc nhóm' },
  ]);

  const [web, db, eng, soft] = await Course.create([
    { title: 'Lập trình Web với MERN', description: 'MongoDB, Express, React và Node.js từ cơ bản đến triển khai.', category: cntt._id, teacher: gv1._id },
    { title: 'Cơ sở dữ liệu MongoDB', description: 'Thiết kế schema, truy vấn và tối ưu với MongoDB.', category: cntt._id, teacher: gv1._id },
    { title: 'Tiếng Anh giao tiếp', description: 'Luyện nghe nói trong môi trường công việc.', category: ngoaiNgu._id, teacher: gv2._id },
    { title: 'Kỹ năng thuyết trình', description: 'Khóa học đã đóng ghi danh (dùng để thử trạng thái closed).', category: kyNang._id, teacher: gv2._id, status: 'closed' },
  ]);

  const [m1, m2] = await Material.create([
    { course: web._id, title: 'Giới thiệu kiến trúc MERN', type: 'reading', content: 'MERN gồm MongoDB, Express, React, Node.js. Client React gọi REST API của Express; Express dùng Mongoose để làm việc với MongoDB.' },
    { course: web._id, title: 'Video: React Hooks cơ bản', type: 'video', url: 'https://www.youtube.com/watch?v=O6P86uwfdR0' },
    { course: db._id, title: 'Mô hình hóa dữ liệu trong MongoDB', type: 'reading', content: 'Chọn giữa nhúng (embed) và tham chiếu (reference) tùy theo cách truy cập dữ liệu.' },
    { course: eng._id, title: 'Từ vựng họp hành', type: 'reading', content: 'agenda, minutes, action item, follow up, deadline.' },
  ]);

  const [a1] = await Assignment.create([
    { course: web._id, title: 'Xây dựng API CRUD với Express', description: 'Viết API quản lý danh sách công việc, có xử lý lỗi.', dueDate: new Date(Date.now() + 7 * day), maxScore: 10 },
    { course: web._id, title: 'Trang React hiển thị danh sách', description: 'Dùng useState/useEffect gọi API và hiển thị dữ liệu.', dueDate: new Date(Date.now() + 14 * day), maxScore: 10 },
    { course: db._id, title: 'Thiết kế schema cho hệ thống bán sách', maxScore: 20 },
  ]);

  await Enrollment.create([
    { course: web._id, student: sv1._id },
    { course: web._id, student: sv2._id },
    { course: db._id, student: sv1._id },
    { course: eng._id, student: sv3._id },
  ]);

  await MaterialProgress.create([{ student: sv1._id, material: m1._id }]);
  await Submission.create([
    { assignment: a1._id, student: sv1._id, textContent: 'Em đã hoàn thành API với các route GET/POST/PUT/DELETE.', score: 9, feedback: 'Làm tốt, nhớ thêm validate đầu vào.', gradedAt: new Date() },
    { assignment: a1._id, student: sv2._id, textContent: 'Bài nộp của Dũng: repo đính kèm trong mô tả.' },
  ]);

  console.log('Đã nạp dữ liệu mẫu. Tài khoản đăng nhập:');
  console.log(`  Admin     : ${admin.email} / ${env.adminPassword}`);
  console.log('  Giảng viên: teacher1@lms.local / Teacher@123');
  console.log('  Sinh viên : student1@lms.local / Student@123');
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed thất bại:', err.message);
  await disconnectDB();
  process.exit(1);
});
