import { signToken } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { oneOf, text } from '../utils/validate.js';

const authPayload = (user) => ({ token: signToken(user), user });

export const register = asyncHandler(async (req, res) => {
  const name = text(req.body.name, 'Họ tên', { max: 100 });
  const email = text(req.body.email, 'Email', { max: 200 });
  const password = text(req.body.password, 'Mật khẩu', { min: 8, max: 128 });
  const role = req.body.role ?? 'student';
  // Không cho tự đăng ký admin.
  oneOf(role, ['student', 'teacher'], 'Vai trò');

  const user = await User.create({ name, email, password, role });
  res.status(201).json(authPayload(user));
});

export const login = asyncHandler(async (req, res) => {
  const email = text(req.body.email, 'Email');
  const password = text(req.body.password, 'Mật khẩu', { max: 128 });

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  // Cùng một thông báo cho sai email/sai mật khẩu để không lộ tài khoản nào tồn tại.
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Email hoặc mật khẩu không đúng');
  }
  if (!user.isActive) throw new ApiError(403, 'Tài khoản đã bị khóa');
  res.json(authPayload(user));
});

export const me = (req, res) => res.json({ user: req.user });

export const changePassword = asyncHandler(async (req, res) => {
  const current = text(req.body.currentPassword, 'Mật khẩu hiện tại', { max: 128 });
  const next = text(req.body.newPassword, 'Mật khẩu mới', { min: 8, max: 128 });

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(current))) throw new ApiError(400, 'Mật khẩu hiện tại không đúng');
  user.password = next;
  await user.save();
  res.json({ message: 'Đã đổi mật khẩu' });
});
