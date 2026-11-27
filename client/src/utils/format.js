const dateFmt = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
export const formatDate = (v) => (v ? dateFmt.format(new Date(v)) : '—');

/** ISO -> giá trị cho <input type="datetime-local"> (giờ địa phương). */
export function toLocalInput(v) {
  if (!v) return '';
  const d = new Date(v);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const roleLabel = { admin: 'Quản trị viên', teacher: 'Giảng viên', student: 'Sinh viên' };
export const materialTypeLabel = { pdf: 'PDF', file: 'Tệp', video: 'Video', reading: 'Bài đọc' };
