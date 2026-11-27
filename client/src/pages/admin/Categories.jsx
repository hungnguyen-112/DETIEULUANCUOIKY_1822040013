import { useState } from 'react';
import api, { errorMessage } from '../../api/client.js';
import { Button, Card, ConfirmModal, EmptyState, ErrorBox, Field, Loading, Modal, PageHeader, inputClass } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';

export default function Categories() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/categories');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/categories/${deleting.id}`);
      toast.success('Đã xóa danh mục');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Danh mục khóa học" actions={<Button onClick={() => setEditing({})}>+ Thêm danh mục</Button>} />
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.categories.length === 0 ? <EmptyState title="Chưa có danh mục nào" /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.categories.map((c) => (
            <Card key={c.id}>
              <h3 className="font-display text-lg font-semibold text-ink-950">{c.name}</h3>
              <p className="mt-1 min-h-10 text-sm text-slate-600">{c.description || '—'}</p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setEditing(c)}>Sửa</Button>
                <Button size="sm" variant="ghost" onClick={() => setDeleting(c)}>Xóa</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {editing && <CategoryForm category={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {deleting && <ConfirmModal message={`Xóa danh mục "${deleting.name}"? Các khóa học thuộc danh mục sẽ chuyển thành "không có danh mục".`} loading={busy} onConfirm={remove} onClose={() => setDeleting(null)} />}
    </>
  );
}

function CategoryForm({ category, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: category?.name || '', description: category?.description || '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (category) await api.put(`/categories/${category.id}`, form);
      else await api.post('/categories', form);
      toast.success('Đã lưu danh mục');
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={category ? 'Sửa danh mục' : 'Thêm danh mục'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <div role="alert" className="rounded-lg bg-pen-50 p-3 text-sm text-pen-700">{error}</div>}
        <Field label="Tên danh mục" htmlFor="cat-name"><input id="cat-name" required maxLength={100} className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Mô tả" htmlFor="cat-desc"><textarea id="cat-desc" rows={3} maxLength={500} className={inputClass} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Hủy</Button>
          <Button type="submit" loading={busy}>Lưu</Button>
        </div>
      </form>
    </Modal>
  );
}
