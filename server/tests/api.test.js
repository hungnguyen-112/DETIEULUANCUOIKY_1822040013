// Chạy: npm test   (cần MongoDB; dùng database riêng lms_test, tự xóa trước khi chạy)
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/lms_test';
process.env.JWT_SECRET = 'test-secret';
process.env.UPLOAD_DIR = new URL('./.uploads/', import.meta.url).pathname;

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';

const { createApp } = await import('../src/app.js');
const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { ensureAdmin } = await import('../src/bootstrap.js');
const { env } = await import('../src/config/env.js');

const app = createApp();
const api = () => request(app);
const auth = (t) => ({ Authorization: `Bearer ${t}` });

async function signup(role, n) {
  const res = await api().post('/api/auth/register').send({
    name: `${role} ${n}`, email: `${role}${n}@test.local`, password: 'Password1!', role,
  });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return { token: res.body.token, id: res.body.user.id };
}

let admin, t1, t2, s1, s2, course, category;

before(async () => {
  await connectDB();
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  await ensureAdmin();
  const res = await api().post('/api/auth/login').send({ email: env.adminEmail, password: env.adminPassword });
  admin = { token: res.body.token, id: res.body.user.id };
  [t1, t2, s1, s2] = await Promise.all([signup('teacher', 1), signup('teacher', 2), signup('student', 1), signup('student', 2)]);
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await disconnectDB();
  fs.rmSync(env.uploadDir, { recursive: true, force: true });
});

describe('Xác thực', () => {
  it('đăng ký không trả mật khẩu và không cho tự làm admin', async () => {
    const ok = await api().post('/api/auth/register').send({ name: 'A', email: 'a@x.io', password: 'Password1!' });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.user.role, 'student');
    assert.equal(ok.body.user.password, undefined);
    const bad = await api().post('/api/auth/register').send({ name: 'B', email: 'b@x.io', password: 'Password1!', role: 'admin' });
    assert.equal(bad.status, 400);
  });
  it('từ chối email trùng, mật khẩu ngắn, thiếu trường', async () => {
    assert.equal((await api().post('/api/auth/register').send({ name: 'X', email: 'STUDENT1@test.local', password: 'Password1!' })).status, 409);
    assert.equal((await api().post('/api/auth/register').send({ name: 'X', email: 'c@x.io', password: 'short' })).status, 400);
    assert.equal((await api().post('/api/auth/register').send({})).status, 400);
  });
  it('đăng nhập đúng/sai và /me', async () => {
    const bad = await api().post('/api/auth/login').send({ email: 'student1@test.local', password: 'wrong-password' });
    assert.equal(bad.status, 401);
    const ok = await api().post('/api/auth/login').send({ email: 'Student1@Test.local', password: 'Password1!' });
    assert.equal(ok.status, 200);
    const me = await api().get('/api/auth/me').set(auth(ok.body.token));
    assert.equal(me.body.user.email, 'student1@test.local');
  });
  it('cần token hợp lệ', async () => {
    assert.equal((await api().get('/api/courses')).status, 401);
    assert.equal((await api().get('/api/courses').set(auth('abc.def.ghi'))).status, 401);
  });
  it('đổi mật khẩu', async () => {
    const u = await signup('student', 9);
    const wrong = await api().post('/api/auth/change-password').set(auth(u.token)).send({ currentPassword: 'nope-nope', newPassword: 'NewPassword2!' });
    assert.equal(wrong.status, 400);
    const ok = await api().post('/api/auth/change-password').set(auth(u.token)).send({ currentPassword: 'Password1!', newPassword: 'NewPassword2!' });
    assert.equal(ok.status, 200);
    assert.equal((await api().post('/api/auth/login').send({ email: 'student9@test.local', password: 'NewPassword2!' })).status, 200);
  });
  it('JSON hỏng trả 400, đường dẫn lạ trả 404', async () => {
    const r = await api().post('/api/auth/login').set('content-type', 'application/json').send('{bad');
    assert.equal(r.status, 400);
    assert.equal((await api().get('/api/khong-co')).status, 404);
  });
});

describe('Danh mục & khóa học', () => {
  it('chỉ admin tạo danh mục', async () => {
    assert.equal((await api().post('/api/categories').set(auth(t1.token)).send({ name: 'CNTT' })).status, 403);
    const r = await api().post('/api/categories').set(auth(admin.token)).send({ name: 'CNTT' });
    assert.equal(r.status, 201);
    category = r.body.category;
    assert.equal((await api().post('/api/categories').set(auth(admin.token)).send({ name: 'CNTT' })).status, 409);
    assert.equal((await api().post('/api/categories').set(auth(admin.token)).send({ name: 'cntt' })).status, 409); // không phân biệt hoa/thường
    assert.equal(r.body.category.nameKey, undefined);
  });
  it('giảng viên tạo khóa học; sinh viên thì không', async () => {
    assert.equal((await api().post('/api/courses').set(auth(s1.token)).send({ title: 'X' })).status, 403);
    assert.equal((await api().post('/api/courses').set(auth(t1.token)).send({ title: '' })).status, 400);
    assert.equal((await api().post('/api/courses').set(auth(t1.token)).send({ title: 'Y', category: '0'.repeat(24) })).status, 400);
    const r = await api().post('/api/courses').set(auth(t1.token)).send({ title: 'Lập trình MERN', description: 'Học MERN', category: category.id });
    assert.equal(r.status, 201);
    course = r.body.course;
    assert.equal(course.category.name, 'CNTT');
    assert.equal(course.teacher.id, t1.id);
  });
  it('chỉ chủ khóa mới sửa được', async () => {
    assert.equal((await api().put(`/api/courses/${course.id}`).set(auth(t2.token)).send({ title: 'Hack' })).status, 403);
    const r = await api().put(`/api/courses/${course.id}`).set(auth(t1.token)).send({ title: 'Lập trình MERN 2' });
    assert.equal(r.body.course.title, 'Lập trình MERN 2');
  });
  it('tìm kiếm, lọc danh mục và ký tự đặc biệt', async () => {
    const q = await api().get('/api/courses?q=mern').set(auth(s1.token));
    assert.equal(q.body.courses.length, 1);
    assert.equal((await api().get('/api/courses?q=.*').set(auth(s1.token))).body.courses.length, 0); // regex được escape
    assert.equal((await api().get(`/api/courses?category=${category.id}`).set(auth(s1.token))).body.courses.length, 1);
    assert.equal((await api().get('/api/courses?category=zzz').set(auth(s1.token))).status, 400);
  });
  it('id sai định dạng/không tồn tại trả 404', async () => {
    assert.equal((await api().get('/api/courses/abc').set(auth(s1.token))).status, 404);
    assert.equal((await api().get(`/api/courses/${'a'.repeat(24)}`).set(auth(s1.token))).status, 404);
  });
});

describe('Ghi danh', () => {
  it('sinh viên ghi danh, không ghi danh trùng, hủy được', async () => {
    assert.equal((await api().post(`/api/courses/${course.id}/enroll`).set(auth(t2.token))).status, 403);
    assert.equal((await api().post(`/api/courses/${course.id}/enroll`).set(auth(s1.token))).status, 201);
    assert.equal((await api().post(`/api/courses/${course.id}/enroll`).set(auth(s1.token))).status, 409);
    assert.equal((await api().post(`/api/courses/${course.id}/enroll`).set(auth(s2.token))).status, 201);
    assert.equal((await api().delete(`/api/courses/${course.id}/enroll`).set(auth(s2.token))).status, 200);
    assert.equal((await api().delete(`/api/courses/${course.id}/enroll`).set(auth(s2.token))).status, 404);
  });
  it('khóa đóng không cho ghi danh', async () => {
    const c = (await api().post('/api/courses').set(auth(t2.token)).send({ title: 'Đóng', status: 'closed' })).body.course;
    assert.equal((await api().post(`/api/courses/${c.id}/enroll`).set(auth(s1.token))).status, 400);
    assert.equal((await api().get(`/api/courses/${c.id}`).set(auth(s1.token))).status, 403);
    const list = await api().get('/api/courses').set(auth(s1.token));
    assert.ok(!list.body.courses.some((x) => x.id === c.id));
  });
  it('chỉ giảng viên chủ khóa xem danh sách sinh viên', async () => {
    assert.equal((await api().get(`/api/courses/${course.id}/students`).set(auth(t2.token))).status, 403);
    assert.equal((await api().get(`/api/courses/${course.id}/students`).set(auth(s1.token))).status, 403);
    const r = await api().get(`/api/courses/${course.id}/students`).set(auth(t1.token));
    assert.equal(r.body.students.length, 1);
    assert.equal(r.body.students[0].email, 'student1@test.local');
  });
});

let video, reading, pdf;
describe('Tài liệu & tiến trình', () => {
  it('tạo bài đọc, video (kiểm tra link) và upload PDF', async () => {
    const m = (b) => api().post(`/api/courses/${course.id}/materials`).set(auth(t1.token)).send(b);
    reading = (await m({ title: 'Bài đọc', type: 'reading', content: 'Nội dung' })).body.material;
    assert.ok(reading.id);
    assert.equal((await m({ title: 'JS', type: 'video', url: 'javascript:alert(1)' })).status, 400);
    video = (await m({ title: 'Video', type: 'video', url: 'https://example.com/v' })).body.material;
    assert.ok(video.id);
    assert.equal((await m({ title: 'Rỗng', type: 'reading' })).status, 400);

    const up = await api().post(`/api/courses/${course.id}/materials`).set(auth(t1.token))
      .field('title', 'Slide').field('type', 'pdf').attach('file', Buffer.from('%PDF-1.4 test'), 'slide.pdf');
    assert.equal(up.status, 201, JSON.stringify(up.body));
    pdf = up.body.material;
    assert.equal(pdf.file.originalName, 'slide.pdf');
    assert.equal(pdf.file.storedName, undefined);

    const bad = await api().post(`/api/courses/${course.id}/materials`).set(auth(t1.token))
      .field('title', 'Bad').field('type', 'pdf').attach('file', Buffer.from('x'), 'virus.exe');
    assert.equal(bad.status, 400);
    const wrongExt = await api().post(`/api/courses/${course.id}/materials`).set(auth(t1.token))
      .field('title', 'Bad').field('type', 'pdf').attach('file', Buffer.from('x'), 'a.txt');
    assert.equal(wrongExt.status, 400);
  });
  it('phân quyền xem/tải tài liệu', async () => {
    assert.equal((await api().get(`/api/courses/${course.id}/materials`).set(auth(s2.token))).status, 403); // chưa ghi danh
    assert.equal((await api().get(`/api/courses/${course.id}/materials`).set(auth(t2.token))).status, 403);
    const list = await api().get(`/api/courses/${course.id}/materials`).set(auth(s1.token));
    assert.equal(list.body.materials.length, 3);
    const dl = await api().get(`/api/materials/${pdf.id}/download`).set(auth(s1.token));
    assert.equal(dl.status, 200);
    assert.match(dl.headers['content-disposition'], /attachment/);
    assert.equal((await api().get(`/api/materials/${pdf.id}/download`).set(auth(s2.token))).status, 403);
    assert.equal((await api().put(`/api/materials/${reading.id}`).set(auth(t2.token)).send({ title: 'x' })).status, 403);
  });
  it('đánh dấu đã học và tính tiến trình', async () => {
    assert.equal((await api().put(`/api/materials/${reading.id}/progress`).set(auth(s1.token)).send({ completed: true })).status, 200);
    assert.equal((await api().put(`/api/materials/${reading.id}/progress`).set(auth(s1.token)).send({ completed: true })).status, 200); // idempotent
    assert.equal((await api().put(`/api/materials/${reading.id}/progress`).set(auth(s2.token)).send({})).status, 403);
    const p = await api().get(`/api/courses/${course.id}/progress`).set(auth(s1.token));
    assert.deepEqual(p.body.progress, { completed: 1, total: 3, percent: 33 });
    const list = await api().get(`/api/courses/${course.id}/materials`).set(auth(s1.token));
    assert.equal(list.body.materials.find((m) => m.id === reading.id).completed, true);
    await api().put(`/api/materials/${reading.id}/progress`).set(auth(s1.token)).send({ completed: false });
    assert.equal((await api().get(`/api/courses/${course.id}/progress`).set(auth(s1.token))).body.progress.completed, 0);
  });
});

let asg, sub;
describe('Bài tập, nộp bài, chấm điểm', () => {
  it('giảng viên tạo bài tập và kiểm tra đầu vào', async () => {
    const mk = (b) => api().post(`/api/courses/${course.id}/assignments`).set(auth(t1.token)).send(b);
    assert.equal((await mk({ title: 'A', maxScore: -1 })).status, 400);
    assert.equal((await mk({ title: 'A', dueDate: 'không phải ngày' })).status, 400);
    assert.equal((await api().post(`/api/courses/${course.id}/assignments`).set(auth(t2.token)).send({ title: 'A' })).status, 403);
    asg = (await mk({ title: 'Bài 1', description: 'Làm đi', dueDate: new Date(Date.now() - 1000).toISOString(), maxScore: 10 })).body.assignment;
    assert.equal(asg.maxScore, 10);
  });
  it('sinh viên phải ghi danh mới nộp được; cần nội dung hoặc tệp', async () => {
    assert.equal((await api().post(`/api/assignments/${asg.id}/submit`).set(auth(s2.token)).send({ textContent: 'x' })).status, 403);
    assert.equal((await api().post(`/api/assignments/${asg.id}/submit`).set(auth(s1.token)).send({})).status, 400);
    const r = await api().post(`/api/assignments/${asg.id}/submit`).set(auth(s1.token)).send({ textContent: 'Bài làm v1' });
    assert.equal(r.status, 201);
    assert.equal(r.body.submission.isLate, true);
    sub = r.body.submission;
  });
  it('nộp lại được cho đến khi bị chấm, kèm tệp', async () => {
    const r = await api().post(`/api/assignments/${asg.id}/submit`).set(auth(s1.token))
      .field('textContent', 'Bài làm v2').attach('file', Buffer.from('code'), 'bai.zip');
    assert.equal(r.status, 200);
    assert.equal(r.body.submission.textContent, 'Bài làm v2');
    assert.equal(r.body.submission.file.originalName, 'bai.zip');
    const dl = (who) => api().get(`/api/submissions/${sub.id}/download`).set(auth(who.token));
    assert.equal((await dl(s1)).status, 200);
    assert.equal((await dl(t1)).status, 200);
    assert.equal((await dl(t2)).status, 403);
    assert.equal((await dl(s2)).status, 403);
  });
  it('chỉ chủ khóa xem bài nộp và chấm điểm trong khoảng hợp lệ', async () => {
    assert.equal((await api().get(`/api/assignments/${asg.id}/submissions`).set(auth(t2.token))).status, 403);
    assert.equal((await api().get(`/api/assignments/${asg.id}/submissions`).set(auth(s1.token))).status, 403);
    const list = await api().get(`/api/assignments/${asg.id}/submissions`).set(auth(t1.token));
    assert.equal(list.body.submissions.length, 1);
    const grade = (b, who = t1) => api().put(`/api/submissions/${sub.id}/grade`).set(auth(who.token)).send(b);
    assert.equal((await grade({ score: 11 })).status, 400);
    assert.equal((await grade({ score: -1 })).status, 400);
    assert.equal((await grade({ score: 'abc' })).status, 400);
    assert.equal((await grade({ score: 8 }, t2)).status, 403);
    const ok = await grade({ score: 8.5, feedback: 'Khá tốt' });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.submission.score, 8.5);
  });
  it('bài đã chấm không nộp lại được; sinh viên xem được điểm', async () => {
    assert.equal((await api().post(`/api/assignments/${asg.id}/submit`).set(auth(s1.token)).send({ textContent: 'v3' })).status, 409);
    const g = await api().get('/api/my/grades').set(auth(s1.token));
    assert.equal(g.body.grades.length, 1);
    assert.equal(g.body.grades[0].score, 8.5);
    assert.equal(g.body.grades[0].assignment.course.title, 'Lập trình MERN 2');
    assert.equal((await api().get('/api/my/grades').set(auth(t1.token))).status, 403);
  });
  it('tiến trình gồm cả tài liệu và bài tập đã nộp', async () => {
    const p = await api().get(`/api/courses/${course.id}/progress`).set(auth(t1.token));
    assert.deepEqual(p.body.progress[s1.id], { completed: 1, total: 4, percent: 25 });
  });
});

describe('Quản trị', () => {
  it('chỉ admin vào được /admin', async () => {
    assert.equal((await api().get('/api/admin/users').set(auth(t1.token))).status, 403);
    const r = await api().get('/api/admin/users?role=teacher').set(auth(admin.token));
    assert.ok(r.body.users.length >= 2 && r.body.users.every((u) => u.role === 'teacher'));
  });
  it('khóa tài khoản có hiệu lực ngay với token cũ', async () => {
    const u = await signup('student', 7);
    assert.equal((await api().get('/api/auth/me').set(auth(u.token))).status, 200);
    assert.equal((await api().put(`/api/admin/users/${u.id}/status`).set(auth(admin.token)).send({ isActive: false })).status, 200);
    assert.equal((await api().get('/api/auth/me').set(auth(u.token))).status, 403);
    assert.equal((await api().post('/api/auth/login').send({ email: 'student7@test.local', password: 'Password1!' })).status, 403);
    await api().put(`/api/admin/users/${u.id}/status`).set(auth(admin.token)).send({ isActive: true });
    assert.equal((await api().get('/api/auth/me').set(auth(u.token))).status, 200);
  });
  it('đổi vai trò có hiệu lực ngay; không tự sửa mình', async () => {
    const u = await signup('student', 8);
    await api().put(`/api/admin/users/${u.id}/role`).set(auth(admin.token)).send({ role: 'teacher' });
    assert.equal((await api().get('/api/auth/me').set(auth(u.token))).body.user.role, 'teacher');
    assert.equal((await api().put(`/api/admin/users/${u.id}/role`).set(auth(admin.token)).send({ role: 'superman' })).status, 400);
    assert.equal((await api().put(`/api/admin/users/${admin.id}/status`).set(auth(admin.token)).send({ isActive: false })).status, 400);
  });
  it('thống kê hệ thống', async () => {
    const r = await api().get('/api/admin/stats').set(auth(admin.token));
    assert.equal(r.body.stats.courses, 2);
    assert.equal(r.body.stats.submissions, 1);
    assert.ok(r.body.stats.users.total >= 7);
  });
});

describe('Xóa và dọn dữ liệu liên quan', () => {
  it('xóa tài liệu/bài tập dọn dữ liệu con', async () => {
    assert.equal((await api().delete(`/api/materials/${pdf.id}`).set(auth(t2.token))).status, 403);
    assert.equal((await api().delete(`/api/materials/${pdf.id}`).set(auth(t1.token))).status, 200);
    assert.equal((await api().get(`/api/materials/${pdf.id}/download`).set(auth(t1.token))).status, 404);
  });
  it('xóa danh mục gỡ liên kết khỏi khóa học', async () => {
    assert.equal((await api().delete(`/api/categories/${category.id}`).set(auth(admin.token))).status, 200);
    const c = await api().get(`/api/courses/${course.id}`).set(auth(t1.token));
    assert.equal(c.body.course.category, null);
  });
  it('admin xóa khóa học: xóa luôn ghi danh, bài tập, bài nộp, tệp', async () => {
    const { Enrollment } = await import('../src/models/Enrollment.js');
    const { Submission } = await import('../src/models/Submission.js');
    const { Assignment } = await import('../src/models/Assignment.js');
    const before = fs.readdirSync(env.uploadDir).length;
    assert.ok(before >= 1);
    assert.equal((await api().delete(`/api/courses/${course.id}`).set(auth(t2.token))).status, 403);
    assert.equal((await api().delete(`/api/courses/${course.id}`).set(auth(admin.token))).status, 200);
    assert.equal(await Enrollment.countDocuments({ course: course.id }), 0);
    assert.equal(await Assignment.countDocuments({ course: course.id }), 0);
    assert.equal(await Submission.countDocuments({ assignment: asg.id }), 0);
    assert.equal(fs.readdirSync(env.uploadDir).length, 0);
    assert.equal((await api().get(`/api/courses/${course.id}`).set(auth(s1.token))).status, 404);
  });
});
