import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';

export const filePath = (storedName) => path.join(env.uploadDir, path.basename(storedName));

export async function removeFile(storedName) {
  if (!storedName) return;
  try {
    await fs.unlink(filePath(storedName));
  } catch {
    /* tệp đã không còn: bỏ qua */
  }
}
