import { createApp } from './app.js';
import { ensureAdmin } from './bootstrap.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { User } from './models/User.js';

async function main() {
  try {
    await connectDB();
  } catch (err) {
    console.error(`Không kết nối được MongoDB tại ${env.mongoUri}\n→ ${err.message}`);
    console.error('Hãy bật MongoDB (hoặc sửa MONGODB_URI trong server/.env) rồi chạy lại.');
    process.exit(1);
  }
  console.log(`Đã kết nối MongoDB: ${env.mongoUri}`);
  await User.init(); // tạo index unique trước khi nhận request
  await ensureAdmin();

  if (env.nodeEnv === 'production' && env.jwtSecret === 'dev-only-secret-change-me') {
    console.warn('CẢNH BÁO: đang dùng JWT_SECRET mặc định. Hãy đặt JWT_SECRET riêng khi triển khai.');
  }
  createApp().listen(env.port, () => console.log(`API chạy tại http://localhost:${env.port}`));
}

main();
