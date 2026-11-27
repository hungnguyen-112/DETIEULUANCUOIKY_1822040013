import { env } from './config/env.js';
import { User } from './models/User.js';

/** Đảm bảo luôn có ít nhất một tài khoản admin để đăng nhập lần đầu. */
export async function ensureAdmin() {
  if (await User.exists({ role: 'admin' })) return null;
  const admin = await User.create({
    name: 'Quản trị viên',
    email: env.adminEmail,
    password: env.adminPassword,
    role: 'admin',
  });
  console.warn(`Đã tạo tài khoản admin mặc định: ${admin.email} — hãy đổi mật khẩu!`);
  return admin;
}
