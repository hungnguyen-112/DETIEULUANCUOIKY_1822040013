import { useState } from 'react';
import api, { errorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { Button, Field, Modal, inputClass } from './ui.jsx';

export default function CourseFormModal({ course, categories, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    title: course?.title || '',
    description: course?.description || '',
    category: course?.category?.id || '',
    status: course?.status || 'open',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = { ...form, category: form.category || null };
      const res = course ? await api.put(`/courses/${course.id}`, body) : await api.post('/courses', body);
      toast.success(course ? 'Đã cập nhật khóa học' : 'Đã tạo khóa học');
      onSaved(res.data.course);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={course ? 'Sửa khóa học' : 'Tạo khóa học'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <div role="alert" className="rounded-lg bg-pen-50 p-3 text-sm text-pen-700">{error}</div>}
        <Field label="Tên khóa học" htmlFor="c-title"><input id="c-title" required maxLength={200} className={inputClass} value={form.title} onChange={set('title')} /></Field>
        <Field label="Mô tả" htmlFor="c-desc"><textarea id="c-desc" rows={4} maxLength={5000} className={inputClass} value={form.description} onChange={set('description')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Danh mục" htmlFor="c-cat">
            <select id="c-cat" className={inputClass} value={form.category} onChange={set('category')}>
              <option value="">— Không có —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Ghi danh" htmlFor="c-status">
            <select id="c-status" className={inputClass} value={form.status} onChange={set('status')}>
              <option value="open">Đang mở</option>
              <option value="closed">Đã đóng</option>
            </select>
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Hủy</Button>
          <Button type="submit" loading={busy}>{course ? 'Lưu' : 'Tạo khóa học'}</Button>
        </div>
      </form>
    </Modal>
  );
}
