import { ApiError } from './ApiError.js';

const OBJECT_ID = /^[a-f\d]{24}$/i;

export const isObjectId = (v) => typeof v === 'string' && OBJECT_ID.test(v);

/** Chuẩn hóa chuỗi: trim, kiểm tra bắt buộc và độ dài. */
export function text(value, label, { min = 1, max = 200, required = true } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new ApiError(400, `${label} là bắt buộc`);
    return undefined;
  }
  if (typeof value !== 'string') throw new ApiError(400, `${label} không hợp lệ`);
  const v = value.trim();
  if (required && v.length < min) throw new ApiError(400, `${label} là bắt buộc`);
  if (v.length > max) throw new ApiError(400, `${label} tối đa ${max} ký tự`);
  return v;
}

export function oneOf(value, allowed, label) {
  if (!allowed.includes(value)) {
    throw new ApiError(400, `${label} phải là một trong: ${allowed.join(', ')}`);
  }
  return value;
}

export function httpUrl(value, label = 'Đường dẫn') {
  let u;
  try {
    u = new URL(value);
  } catch {
    throw new ApiError(400, `${label} không hợp lệ`);
  }
  if (!['http:', 'https:'].includes(u.protocol)) {
    throw new ApiError(400, `${label} chỉ chấp nhận http:// hoặc https://`);
  }
  return u.toString();
}

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function booleanFrom(value) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}
