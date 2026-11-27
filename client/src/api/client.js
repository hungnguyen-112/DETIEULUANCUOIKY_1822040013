import axios from 'axios';

const TOKEN_KEY = 'lms_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// AuthContext đăng ký callback để tự đăng xuất khi token hết hạn / tài khoản bị khóa.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url || '';
    if (error.response?.status === 401 && !url.startsWith('/auth/login')) onUnauthorized();
    return Promise.reject(error);
  },
);

/** Lấy thông báo lỗi thân thiện từ response của API. */
export function errorMessage(error) {
  if (error.response?.data?.error) return error.response.data.error;
  if (error.code === 'ERR_NETWORK') return 'Không kết nối được máy chủ. Hãy kiểm tra backend đã chạy chưa.';
  return error.message || 'Đã có lỗi xảy ra';
}

/** Tải tệp có xác thực (header Authorization) rồi lưu về máy. */
export async function downloadFile(url, fallbackName = 'download') {
  const res = await api.get(url, { responseType: 'blob' });
  const match = /filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i.exec(res.headers['content-disposition'] || '');
  const name = match ? decodeURIComponent(match[1] || match[2]) : fallbackName;
  const href = URL.createObjectURL(res.data);
  const a = Object.assign(document.createElement('a'), { href, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
}

export default api;
