import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED = new Set([
  '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.md', '.csv',
  '.zip', '.rar', '.7z', '.png', '.jpg', '.jpeg', '.gif',
]);

fs.mkdirSync(env.uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, env.uploadDir),
  // Tên ngẫu nhiên (UUID): không tin tên tệp do người dùng gửi.
  filename: (_req, file, cb) =>
    cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
});

export const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED.has(ext)) return cb(new ApiError(400, `Định dạng tệp ${ext || '(không có)'} không được hỗ trợ`));
    cb(null, true);
  },
}).single('file');

/** multer đặt tên gốc theo latin1; chuyển lại UTF-8 để giữ tiếng Việt. */
export const originalName = (file) => Buffer.from(file.originalname, 'latin1').toString('utf8');
