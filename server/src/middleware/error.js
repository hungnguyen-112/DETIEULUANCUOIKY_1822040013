import mongoose from 'mongoose';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

export function notFound(_req, _res, next) {
  next(new ApiError(404, 'Không tìm thấy tài nguyên'));
}

function duplicateMessage(err) {
  const keys = Object.keys(err.keyPattern || err.keyValue || {});
  const hint = keys.join(',') + ' ' + (err.message || '');
  if (/email/.test(hint)) return 'Email đã được sử dụng';
  if (/name/.test(hint) && !/student/.test(hint)) return 'Tên đã tồn tại';
  if (/student/.test(hint) && /course/.test(hint)) return 'Bạn đã ghi danh khóa học này';
  return 'Dữ liệu đã tồn tại';
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join('; ');
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = 'Dữ liệu không hợp lệ';
  } else if (err.code === 11000) {
    status = 409;
    message = duplicateMessage(err);
  } else if (err instanceof multer.MulterError) {
    status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Tệp quá lớn (tối đa 20 MB)' : 'Tải tệp không hợp lệ';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'JSON không hợp lệ';
  }

  if (status >= 500) {
    console.error(err);
    message = 'Lỗi máy chủ, vui lòng thử lại sau';
  }
  res.status(status).json({ error: message });
}
