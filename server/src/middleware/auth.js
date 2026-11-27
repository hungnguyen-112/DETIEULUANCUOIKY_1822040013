import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

/** Yêu cầu đăng nhập. Luôn đọc lại user từ DB để khóa/đổi vai trò có hiệu lực ngay. */
export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Bạn chưa đăng nhập');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn');
  }
  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, 'Tài khoản không tồn tại');
  if (!user.isActive) throw new ApiError(403, 'Tài khoản đã bị khóa');
  req.user = user;
  next();
});

/** Giới hạn theo vai trò: authorize('teacher', 'admin'). */
export const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'Bạn không có quyền thực hiện thao tác này'));
    }
    next();
  };
