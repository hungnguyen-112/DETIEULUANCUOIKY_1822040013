import { useState } from 'react';
import api, { downloadFile, errorMessage } from '../../api/client.js';
import { Badge, Button, Card, ConfirmModal, EmptyState, ErrorBox, Field, Loading, Modal, inputClass } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { formatDate, toLocalInput } from '../../utils/format.js';

export default function AssignmentsTab({ courseId, role, onProgress }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(`/courses/${courseId}/assignments`);
  const [editing, setEditing] = useState(null); // null | {} (tạo mới) | assignment
  const [deleting, setDeleting] = useState(null);
  const [grading, setGrading] = useState(null);
  const [busy, setBusy] = useState(false);
  const canManage = role === 'owner';
  const canGrade = role === 'owner' || role === 'admin';

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/assignments/${deleting.id}`);
      toast.success('Đã xóa bài tập');
      setDeleting(null);
      reload();
      onProgress?.();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {canManage && <div className="mb-4 flex justify-end"><Button onClick={() => setEditing({})}>+ Thêm bài tập</Button></div>}
      {data.assignments.length === 0 ? (
        <EmptyState title="Chưa có bài tập nào" />
      ) : (
        <ul className="space-y-4">
          {data.assignments.map((a) => (
            <li key={a.id}>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-ink-950">{a.title}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">Hạn nộp {formatDate(a.dueDate)}, điểm tối đa {a.maxScore}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {canGrade && <Button size="sm" variant="secondary" onClick={() => setGrading(a)}>Bài nộp ({a.submissionCount ?? 0})</Button>}
                    {canManage && <Button size="sm" variant="secondary" onClick={() => setEditing(a)}>Sửa</Button>}
                    {canManage && <Button size="sm" variant="ghost" onClick={() => setDeleting(a)}>Xóa</Button>}
                  </div>
                </div>
                {a.description && <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{a.description}</p>}
                {role === 'student' && <SubmissionPanel assignment={a} onChanged={() => { reload(); onProgress?.(); }} />}
              </Card>
            </li>
          ))}
        </ul>
      )}

      {editing && <AssignmentForm courseId={courseId} assignment={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); onProgress?.(); }} />}
      {deleting && <ConfirmModal message={`Xóa bài tập "${deleting.title}" cùng toàn bộ bài nộp?`} loading={busy} onConfirm={remove} onClose={() => setDeleting(null)} />}
      {grading && <SubmissionsModal assignment={grading} canGrade={role === 'owner'} onClose={() => setGrading(null)} onChanged={reload} />}
    </div>
  );
}

function SubmissionPanel({ assignment, onChanged }) {
  const toast = useToast();
  const sub = assignment.submission;
  const graded = Boolean(sub?.gradedAt);
  const [text, setText] = useState(sub?.textContent || '');
  const [file, setFile] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const late = assignment.dueDate && new Date(assignment.dueDate) < new Date();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = new FormData();
      body.append('textContent', text);
      if (file) body.append('file', file);
      await api.post(`/assignments/${assignment.id}/submit`, body);
      toast.success('Đã nộp bài');
      setOpen(false);
      setFile(null);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 rounded-lg bg-ink-50 p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {!sub && <Badge color={late ? 'red' : 'slate'}>{late ? 'Quá hạn · chưa nộp' : 'Chưa nộp'}</Badge>}
        {sub && !graded && <Badge color="indigo">Đã nộp · chờ chấm</Badge>}
        {graded && <Badge color="green">Đã chấm: {sub.score}/{assignment.maxScore}</Badge>}
        {sub && <span className="text-xs text-slate-500">Nộp lúc {formatDate(sub.submittedAt)}</span>}
      </div>
      {graded && sub.feedback && <p className="mt-2 text-sm text-slate-700"><span className="font-medium">Nhận xét:</span> {sub.feedback}</p>}
      {sub?.file && (
        <button className="mt-2 text-sm text-ink-600 hover:underline" onClick={() => downloadFile(`/submissions/${sub.id}/download`, sub.file.originalName).catch((e) => toast.error(errorMessage(e)))}>
          Tệp đã nộp: {sub.file.originalName}
        </button>
      )}
      {!graded && !open && <div className="mt-3"><Button size="sm" onClick={() => setOpen(true)}>{sub ? 'Nộp lại' : 'Nộp bài'}</Button></div>}
      {!graded && open && (
        <form onSubmit={submit} className="mt-3 space-y-3">
          <textarea aria-label="Nội dung bài làm" rows={4} placeholder="Nhập nội dung bài làm…" className={inputClass} value={text} onChange={(e) => setText(e.target.value)} />
          <input type="file" aria-label="Tệp đính kèm" className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-ink-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-ink-700" onChange={(e) => setFile(e.target.files[0] || null)} />
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={busy}>Gửi bài</Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => setOpen(false)}>Hủy</Button>
          </div>
        </form>
      )}
    </div>
  );
}

function AssignmentForm({ courseId, assignment, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    title: assignment?.title || '',
    description: assignment?.description || '',
    dueDate: toLocalInput(assignment?.dueDate),
    maxScore: assignment?.maxScore ?? 10,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = { ...form, dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null, maxScore: Number(form.maxScore) };
      if (assignment) await api.put(`/assignments/${assignment.id}`, body);
      else await api.post(`/courses/${courseId}/assignments`, body);
      toast.success(assignment ? 'Đã cập nhật bài tập' : 'Đã tạo bài tập');
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={assignment ? 'Sửa bài tập' : 'Thêm bài tập'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <div role="alert" className="rounded-lg bg-pen-50 p-3 text-sm text-pen-700">{error}</div>}
        <Field label="Tiêu đề" htmlFor="a-title"><input id="a-title" required maxLength={200} className={inputClass} value={form.title} onChange={set('title')} /></Field>
        <Field label="Mô tả" htmlFor="a-desc"><textarea id="a-desc" rows={4} className={inputClass} value={form.description} onChange={set('description')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Hạn nộp" htmlFor="a-due"><input id="a-due" type="datetime-local" className={inputClass} value={form.dueDate} onChange={set('dueDate')} /></Field>
          <Field label="Điểm tối đa" htmlFor="a-max"><input id="a-max" type="number" min="1" max="1000" step="any" required className={inputClass} value={form.maxScore} onChange={set('maxScore')} /></Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Hủy</Button>
          <Button type="submit" loading={busy}>{assignment ? 'Lưu' : 'Tạo bài tập'}</Button>
        </div>
      </form>
    </Modal>
  );
}

function SubmissionsModal({ assignment, canGrade, onClose, onChanged }) {
  const { data, loading, error, reload } = useFetch(`/assignments/${assignment.id}/submissions`);
  return (
    <Modal title={`Bài nộp: ${assignment.title}`} onClose={onClose} wide>
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.submissions.length === 0 ? (
        <EmptyState title="Chưa có bài nộp nào" />
      ) : (
        <ul className="space-y-4">
          {data.submissions.map((s) => (
            <li key={s.id}><SubmissionRow submission={s} maxScore={assignment.maxScore} canGrade={canGrade} onSaved={() => { reload(); onChanged(); }} /></li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

function SubmissionRow({ submission: s, maxScore, canGrade, onSaved }) {
  const toast = useToast();
  const [score, setScore] = useState(s.score ?? '');
  const [feedback, setFeedback] = useState(s.feedback || '');
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.put(`/submissions/${s.id}/grade`, { score: Number(score), feedback });
      toast.success('Đã lưu điểm');
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-ink-100 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><span className="font-medium text-ink-950">{s.student.name}</span> <span className="text-xs text-slate-500">{s.student.email}</span></div>
        <div className="flex gap-2">
          {s.isLate && <Badge color="red">Nộp trễ</Badge>}
          {s.gradedAt ? <Badge color="green">{s.score}/{maxScore}</Badge> : <Badge color="amber">Chưa chấm</Badge>}
        </div>
      </div>
      <p className="mt-1 text-xs text-slate-500">Nộp lúc {formatDate(s.submittedAt)}</p>
      {s.textContent && <p className="mt-2 whitespace-pre-line rounded bg-slate-50 p-3 text-sm text-slate-700">{s.textContent}</p>}
      {s.file && (
        <button className="mt-2 text-sm text-ink-600 hover:underline" onClick={() => downloadFile(`/submissions/${s.id}/download`, s.file.originalName).catch((e) => toast.error(errorMessage(e)))}>
          Tải tệp: {s.file.originalName}
        </button>
      )}
      {canGrade && (
        <form onSubmit={save} className="mt-3 grid gap-3 sm:grid-cols-[8rem_1fr_auto] sm:items-end">
          <Field label={`Điểm (0–${maxScore})`}><input type="number" required min="0" max={maxScore} step="any" className={inputClass} value={score} onChange={(e) => setScore(e.target.value)} /></Field>
          <Field label="Nhận xét"><input className={inputClass} value={feedback} onChange={(e) => setFeedback(e.target.value)} /></Field>
          <Button type="submit" loading={busy}>Lưu điểm</Button>
        </form>
      )}
    </div>
  );
}
