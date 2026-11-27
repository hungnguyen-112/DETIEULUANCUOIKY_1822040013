import { Assignment } from '../models/Assignment.js';
import { Enrollment } from '../models/Enrollment.js';
import { Submission } from '../models/Submission.js';
import { originalName } from '../middleware/upload.js';
import { loadCourse, requireOwner, requireView } from '../services/access.js';
import { deleteAssignments } from '../services/cascade.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { filePath, removeFile } from '../utils/files.js';
import { text } from '../utils/validate.js';

function parseDue(value) {
  if (value === undefined || value === null || value === '') return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new ApiError(400, 'Hạn nộp không hợp lệ');
  return d;
}

function parseMaxScore(value) {
  if (value === undefined || value === '') return undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > 1000) throw new ApiError(400, 'Điểm tối đa phải là số từ 1 đến 1000');
  return n;
}

const submissionView = (s) => ({
  ...s.toJSON(),
  file: s.file?.storedName ? { originalName: s.file.originalName } : undefined,
});

export const listAssignments = asyncHandler(async (req, res) => {
  const course = await loadCourse(req.params.id);
  const role = await requireView(req.user, course);
  const assignments = await Assignment.find({ course: course._id }).sort({ createdAt: 1 });
  const ids = assignments.map((a) => a._id);

  let extra = () => ({});
  if (role === 'student') {
    const subs = await Submission.find({ student: req.user._id, assignment: { $in: ids } });
    const byA = new Map(subs.map((s) => [String(s.assignment), s]));
    extra = (a) => ({ submission: byA.has(String(a._id)) ? submissionView(byA.get(String(a._id))) : null });
  } else {
    const subs = await Submission.find({ assignment: { $in: ids } }).select('assignment');
    const counts = new Map();
    for (const s of subs) counts.set(String(s.assignment), (counts.get(String(s.assignment)) || 0) + 1);
    extra = (a) => ({ submissionCount: counts.get(String(a._id)) || 0 });
  }
  res.json({ assignments: assignments.map((a) => ({ ...a.toJSON(), ...extra(a) })) });
});

export const createAssignment = asyncHandler(async (req, res) => {
  const course = await loadCourse(req.params.id);
  requireOwner(req.user, course);
  const assignment = await Assignment.create({
    course: course._id,
    title: text(req.body.title, 'Tiêu đề bài tập'),
    description: text(req.body.description, 'Mô tả', { max: 5000, required: false }) ?? '',
    dueDate: parseDue(req.body.dueDate),
    maxScore: parseMaxScore(req.body.maxScore),
  });
  res.status(201).json({ assignment });
});

async function loadAssignment(id) {
  const assignment = await Assignment.findById(id);
  if (!assignment) throw new ApiError(404, 'Không tìm thấy bài tập');
  return { assignment, course: await loadCourse(assignment.course) };
}

export const updateAssignment = asyncHandler(async (req, res) => {
  const { assignment, course } = await loadAssignment(req.params.id);
  requireOwner(req.user, course);
  const b = req.body;
  if (b.title !== undefined) assignment.title = text(b.title, 'Tiêu đề bài tập');
  if (b.description !== undefined) assignment.description = text(b.description, 'Mô tả', { max: 5000, required: false }) ?? '';
  if (b.dueDate !== undefined) assignment.dueDate = parseDue(b.dueDate);
  if (b.maxScore !== undefined) assignment.maxScore = parseMaxScore(b.maxScore);
  await assignment.save();
  res.json({ assignment });
});

export const removeAssignment = asyncHandler(async (req, res) => {
  const { assignment, course } = await loadAssignment(req.params.id);
  requireOwner(req.user, course);
  await deleteAssignments({ _id: assignment._id });
  res.json({ message: 'Đã xóa bài tập' });
});

export const submit = asyncHandler(async (req, res) => {
  const newFile = req.file;
  try {
    const { assignment, course } = await loadAssignment(req.params.id);
    const enrolled = await Enrollment.exists({ course: course._id, student: req.user._id });
    if (!enrolled) throw new ApiError(403, 'Bạn cần ghi danh khóa học trước khi nộp bài');

    const textContent = text(req.body.textContent, 'Nội dung bài làm', { max: 20000, required: false }) ?? '';
    if (!textContent && !newFile) throw new ApiError(400, 'Vui lòng nhập nội dung hoặc đính kèm tệp');

    const existing = await Submission.findOne({ assignment: assignment._id, student: req.user._id });
    if (existing?.gradedAt) throw new ApiError(409, 'Bài đã được chấm điểm, không thể nộp lại');

    const oldStored = existing?.file?.storedName;
    const submission = existing || new Submission({ assignment: assignment._id, student: req.user._id });
    submission.textContent = textContent;
    if (newFile) submission.file = { originalName: originalName(newFile), storedName: newFile.filename };
    submission.submittedAt = new Date();
    await submission.save();
    if (newFile && oldStored) await removeFile(oldStored);

    const isLate = Boolean(assignment.dueDate && submission.submittedAt > assignment.dueDate);
    res.status(existing ? 200 : 201).json({ submission: { ...submissionView(submission), isLate } });
  } catch (err) {
    await removeFile(newFile?.filename);
    throw err;
  }
});

export const listSubmissions = asyncHandler(async (req, res) => {
  const { assignment, course } = await loadAssignment(req.params.id);
  if (req.user.role !== 'admin') requireOwner(req.user, course);
  const subs = await Submission.find({ assignment: assignment._id }).sort({ submittedAt: -1 }).populate('student', 'name email');
  res.json({
    assignment,
    submissions: subs.map((s) => ({
      ...submissionView(s),
      isLate: Boolean(assignment.dueDate && s.submittedAt > assignment.dueDate),
    })),
  });
});

async function loadSubmission(id) {
  const submission = await Submission.findById(id);
  if (!submission) throw new ApiError(404, 'Không tìm thấy bài nộp');
  const { assignment, course } = await loadAssignment(submission.assignment);
  return { submission, assignment, course };
}

export const grade = asyncHandler(async (req, res) => {
  const { submission, assignment, course } = await loadSubmission(req.params.id);
  requireOwner(req.user, course);
  const score = Number(req.body.score);
  if (req.body.score === undefined || req.body.score === '' || !Number.isFinite(score)) {
    throw new ApiError(400, 'Điểm phải là một số');
  }
  if (score < 0 || score > assignment.maxScore) {
    throw new ApiError(400, `Điểm phải nằm trong khoảng 0 đến ${assignment.maxScore}`);
  }
  submission.score = score;
  submission.feedback = text(req.body.feedback, 'Nhận xét', { max: 5000, required: false }) ?? '';
  submission.gradedAt = new Date();
  await submission.save();
  res.json({ submission: submissionView(submission) });
});

export const downloadSubmission = asyncHandler(async (req, res) => {
  const { submission, course } = await loadSubmission(req.params.id);
  const isOwner = req.user.role === 'teacher' && course.teacher.equals(req.user._id);
  const isAuthor = submission.student.equals(req.user._id);
  if (!isOwner && !isAuthor && req.user.role !== 'admin') throw new ApiError(403, 'Bạn không có quyền tải bài nộp này');
  if (!submission.file?.storedName) throw new ApiError(404, 'Bài nộp không có tệp đính kèm');
  res.download(filePath(submission.file.storedName), submission.file.originalName, { dotfiles: 'allow' });
});

export const myGrades = asyncHandler(async (req, res) => {
  const subs = await Submission.find({ student: req.user._id }).sort({ submittedAt: -1 }).populate({
    path: 'assignment',
    select: 'title maxScore dueDate course',
    populate: { path: 'course', select: 'title' },
  });
  res.json({ grades: subs.filter((s) => s.assignment).map(submissionView) });
});
