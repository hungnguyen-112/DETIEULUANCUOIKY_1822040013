import path from 'node:path';
import { Material, MATERIAL_TYPES } from '../models/Material.js';
import { MaterialProgress } from '../models/MaterialProgress.js';
import { originalName } from '../middleware/upload.js';
import { loadCourse, requireOwner, requireView } from '../services/access.js';
import { deleteMaterials } from '../services/cascade.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { filePath, removeFile } from '../utils/files.js';
import { booleanFrom, httpUrl, oneOf, text } from '../utils/validate.js';

export const listMaterials = asyncHandler(async (req, res) => {
  const course = await loadCourse(req.params.id);
  const role = await requireView(req.user, course);
  const materials = await Material.find({ course: course._id }).sort({ createdAt: 1 });
  let done = new Set();
  if (role === 'student') {
    const rows = await MaterialProgress.find({ student: req.user._id, material: { $in: materials.map((m) => m._id) } });
    done = new Set(rows.map((r) => String(r.material)));
  }
  res.json({
    materials: materials.map((m) => ({
      ...m.toJSON(),
      file: m.file?.storedName ? { originalName: m.file.originalName } : undefined, // không lộ tên lưu trên đĩa
      ...(role === 'student' ? { completed: done.has(String(m._id)) } : {}),
    })),
  });
});

export const createMaterial = asyncHandler(async (req, res) => {
  try {
    const course = await loadCourse(req.params.id);
    requireOwner(req.user, course);
    const title = text(req.body.title, 'Tiêu đề');
    const type = oneOf(req.body.type, MATERIAL_TYPES, 'Loại tài liệu');
    const data = { course: course._id, title, type };

    if (type === 'pdf' || type === 'file') {
      if (!req.file) throw new ApiError(400, 'Vui lòng chọn tệp để tải lên');
      if (type === 'pdf' && path.extname(req.file.originalname).toLowerCase() !== '.pdf') {
        throw new ApiError(400, 'Tài liệu loại PDF phải là tệp .pdf');
      }
      data.file = { originalName: originalName(req.file), storedName: req.file.filename };
    } else if (type === 'video') {
      data.url = httpUrl(text(req.body.url, 'Link video', { max: 1000 }), 'Link video');
    } else {
      data.content = text(req.body.content, 'Nội dung bài đọc', { max: 50000 });
    }
    const material = await Material.create(data);
    res.status(201).json({ material: { ...material.toJSON(), file: data.file ? { originalName: data.file.originalName } : undefined } });
  } catch (err) {
    await removeFile(req.file?.filename); // đừng để lại tệp mồ côi khi dữ liệu không hợp lệ
    throw err;
  }
});

async function loadMaterial(id) {
  const material = await Material.findById(id);
  if (!material) throw new ApiError(404, 'Không tìm thấy tài liệu');
  return { material, course: await loadCourse(material.course) };
}

export const updateMaterial = asyncHandler(async (req, res) => {
  const { material, course } = await loadMaterial(req.params.id);
  requireOwner(req.user, course);
  const b = req.body;
  if (b.title !== undefined) material.title = text(b.title, 'Tiêu đề');
  if (material.type === 'video' && b.url !== undefined) material.url = httpUrl(text(b.url, 'Link video', { max: 1000 }), 'Link video');
  if (material.type === 'reading' && b.content !== undefined) material.content = text(b.content, 'Nội dung bài đọc', { max: 50000 });
  await material.save();
  res.json({ material });
});

export const removeMaterial = asyncHandler(async (req, res) => {
  const { material, course } = await loadMaterial(req.params.id);
  requireOwner(req.user, course);
  await deleteMaterials({ _id: material._id });
  res.json({ message: 'Đã xóa tài liệu' });
});

export const downloadMaterial = asyncHandler(async (req, res) => {
  const { material, course } = await loadMaterial(req.params.id);
  await requireView(req.user, course);
  if (!material.file?.storedName) throw new ApiError(404, 'Tài liệu này không có tệp đính kèm');
  res.download(filePath(material.file.storedName), material.file.originalName, { dotfiles: 'allow' });
});

export const setProgress = asyncHandler(async (req, res) => {
  const { material, course } = await loadMaterial(req.params.id);
  await requireView(req.user, course); // chỉ sinh viên đã ghi danh tới được đây (route giới hạn vai trò)
  const completed = booleanFrom(req.body.completed ?? true);
  if (completed === undefined) throw new ApiError(400, 'Giá trị completed không hợp lệ');
  if (completed) {
    await MaterialProgress.updateOne(
      { student: req.user._id, material: material._id },
      { $setOnInsert: { student: req.user._id, material: material._id } },
      { upsert: true },
    );
  } else {
    await MaterialProgress.deleteOne({ student: req.user._id, material: material._id });
  }
  res.json({ completed });
});
