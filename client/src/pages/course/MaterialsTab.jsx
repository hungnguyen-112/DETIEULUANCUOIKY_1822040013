import { useState } from 'react';
import api, { downloadFile, errorMessage } from '../../api/client.js';
import { Badge, Button, Card, ConfirmModal, EmptyState, ErrorBox, Field, Loading, Modal, inputClass } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { materialTypeLabel } from '../../utils/format.js';

export default function MaterialsTab({ courseId, role, onProgress }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(`/courses/${courseId}/materials`);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [reading, setReading] = useState(null);
  const [busy, setBusy] = useState(false);
  const canManage = role === 'owner';
  const isStudent = role === 'student';

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const toggle = async (m) => {
    try {
      await api.put(`/materials/${m.id}/progress`, { completed: !m.completed });
      reload();
      onProgress?.();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const download = async (m) => {
    try { await downloadFile(`/materials/${m.id}/download`, m.file?.originalName); } catch (err) { toast.error(errorMessage(err)); }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/materials/${deleting.id}`);
      toast.success('Đã xóa tài liệu');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {canManage && <div className="mb-4 flex justify-end"><Button onClick={() => setAdding(true)}>+ Thêm tài liệu</Button></div>}
      {data.materials.length === 0 ? (
        <EmptyState title="Chưa có tài liệu nào" hint={canManage ? 'Thêm PDF, tệp, link video hoặc bài đọc cho sinh viên.' : undefined} />
      ) : (
        <ul className="space-y-3">
          {data.materials.map((m) => (
            <li key={m.id}>
              <Card className="flex flex-wrap items-center gap-3 py-4">
                {isStudent && (
                  <input type="checkbox" className="h-5 w-5 rounded border-slate-300 text-ink-600" checked={Boolean(m.completed)} onChange={() => toggle(m)} aria-label={`Đánh dấu đã học: ${m.title}`} />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`font-medium ${m.completed ? 'text-slate-400 line-through' : 'text-ink-950'}`}>{m.title}</span>
                    <Badge>{materialTypeLabel[m.type]}</Badge>
                  </div>
                  {m.file && <p className="mt-0.5 truncate text-xs text-slate-500">{m.file.originalName}</p>}
                </div>
                <div className="flex gap-2">
                  {m.file && <Button size="sm" variant="secondary" onClick={() => download(m)}>Tải xuống</Button>}
                  {m.type === 'video' && <a href={m.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-ink-200 hover:bg-slate-50">Mở video</a>}
                  {m.type === 'reading' && <Button size="sm" variant="secondary" onClick={() => setReading(m)}>Đọc</Button>}
                  {canManage && <Button size="sm" variant="ghost" onClick={() => setDeleting(m)}>Xóa</Button>}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {adding && <MaterialForm courseId={courseId} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); onProgress?.(); }} />}
      {deleting && <ConfirmModal message={`Xóa tài liệu "${deleting.title}"?`} loading={busy} onConfirm={remove} onClose={() => setDeleting(null)} />}
      {reading && (
        <Modal title={reading.title} onClose={() => setReading(null)} wide>
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{reading.content}</p>
        </Modal>
      )}
    </div>
  );
}

function MaterialForm({ courseId, onClose, onSaved }) {
  const toast = useToast();
  const [type, setType] = useState('reading');
  const [form, setForm] = useState({ title: '', url: '', content: '' });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = new FormData();
      body.append('title', form.title);
      body.append('type', type);
      if (type === 'video') body.append('url', form.url);
      if (type === 'reading') body.append('content', form.content);
      if ((type === 'pdf' || type === 'file') && file) body.append('file', file);
      await api.post(`/courses/${courseId}/materials`, body);
      toast.success('Đã thêm tài liệu');
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Thêm tài liệu" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <div role="alert" className="rounded-lg bg-pen-50 p-3 text-sm text-pen-700">{error}</div>}
        <Field label="Loại tài liệu" htmlFor="m-type">
          <select id="m-type" className={inputClass} value={type} onChange={(e) => setType(e.target.value)}>
            <option value="reading">Bài đọc</option>
            <option value="video">Link video</option>
            <option value="pdf">Tệp PDF</option>
            <option value="file">Tệp khác</option>
          </select>
        </Field>
        <Field label="Tiêu đề" htmlFor="m-title"><input id="m-title" required maxLength={200} className={inputClass} value={form.title} onChange={set('title')} /></Field>
        {type === 'video' && <Field label="Link video" htmlFor="m-url"><input id="m-url" type="url" required placeholder="https://…" className={inputClass} value={form.url} onChange={set('url')} /></Field>}
        {type === 'reading' && <Field label="Nội dung" htmlFor="m-content"><textarea id="m-content" required rows={6} className={inputClass} value={form.content} onChange={set('content')} /></Field>}
        {(type === 'pdf' || type === 'file') && (
          <Field label="Chọn tệp" htmlFor="m-file" hint="Tối đa 20 MB">
            <input id="m-file" type="file" required accept={type === 'pdf' ? '.pdf' : undefined} className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-ink-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-ink-700" onChange={(e) => setFile(e.target.files[0] || null)} />
          </Field>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Hủy</Button>
          <Button type="submit" loading={busy}>Thêm</Button>
        </div>
      </form>
    </Modal>
  );
}
