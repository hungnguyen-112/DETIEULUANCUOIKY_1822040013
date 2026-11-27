import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../../api/client.js';
import CourseFormModal from '../../components/CourseFormModal.jsx';
import { coverFor } from '../../utils/cover.js';
import { Badge, Button, Card, ConfirmModal, ErrorBox, Loading, ProgressBar } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import AssignmentsTab from './AssignmentsTab.jsx';
import MaterialsTab from './MaterialsTab.jsx';
import StudentsTab from './StudentsTab.jsx';

export default function CourseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(`/courses/${id}`);
  const { data: cats } = useFetch('/categories');
  const [tab, setTab] = useState('overview');
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);

  const isStudent = user.role === 'student';
  const { data: progress, reload: reloadProgress } = useFetch(data?.course.role === 'student' ? `/courses/${id}/progress` : null);

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const course = data.course;
  const role = course.role; // 'owner' | 'student' | 'admin' | null
  const canManage = role === 'owner';
  const canView = Boolean(role);

  const act = async (fn, okMsg) => {
    setBusy(true);
    try {
      await fn();
      if (okMsg) toast.success(okMsg);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const enroll = () => act(async () => { await api.post(`/courses/${id}/enroll`); reload(); }, 'Ghi danh thành công');
  const unenroll = () => act(async () => { await api.delete(`/courses/${id}/enroll`); reload(); setTab('overview'); }, 'Đã hủy ghi danh');
  const remove = () => act(async () => { await api.delete(`/courses/${id}`); navigate(user.role === 'admin' ? '/courses' : '/my-courses'); }, 'Đã xóa khóa học');

  const tabs = [['overview', 'Tổng quan']];
  if (canView) tabs.push(['materials', 'Tài liệu'], ['assignments', 'Bài tập']);
  if (role === 'owner' || role === 'admin') tabs.push(['students', 'Sinh viên']);

  return (
    <>
      <Link to="/courses" className="mb-3 inline-block text-sm text-slate-500 hover:text-ink-600">← Danh sách khóa học</Link>
      <div className="mb-6 overflow-hidden rounded-lg border border-ink-100 bg-white">
        <div className="cover-lines h-16" style={{ backgroundColor: coverFor(course) }} />
        <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap gap-2">
              {course.category && <Badge color="indigo">{course.category.name}</Badge>}
              <Badge color={course.status === 'open' ? 'green' : 'amber'}>{course.status === 'open' ? 'Đang mở ghi danh' : 'Đã đóng ghi danh'}</Badge>
            </div>
            <h1 className="font-display text-3xl font-bold text-ink-950">{course.title}</h1>
            <p className="mt-1.5 text-sm text-slate-600">Giảng viên {course.teacher?.name}, {course.enrollmentCount} sinh viên</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isStudent && !role && course.status === 'open' && <Button loading={busy} onClick={enroll}>Ghi danh</Button>}
            {isStudent && role === 'student' && <Button variant="secondary" loading={busy} onClick={unenroll}>Hủy ghi danh</Button>}
            {canManage && <Button variant="secondary" onClick={() => setEditing(true)}>Sửa</Button>}
            {(canManage || user.role === 'admin') && <Button variant="danger" onClick={() => setDeleting(true)}>Xóa</Button>}
          </div>
        </div>
        {progress?.progress && (
          <div className="mt-5 max-w-md">
            <ProgressBar percent={progress.progress.percent} label={`Tiến trình học tập (${progress.progress.completed}/${progress.progress.total})`} />
          </div>
        )}
        </div>
      </div>

      <div className="mb-5 flex gap-1 overflow-x-auto border-b border-ink-100" role="tablist">
        {tabs.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
            className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium ${tab === key ? 'border-pen-500 text-ink-950' : 'border-transparent text-slate-500 hover:text-ink-800'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <Card>
          <h2 className="mb-2 font-display text-lg font-semibold text-ink-950">Giới thiệu</h2>
          <p className="whitespace-pre-line text-sm text-slate-700">{course.description || 'Chưa có mô tả.'}</p>
          {!canView && isStudent && <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Hãy ghi danh để xem tài liệu và làm bài tập.</p>}
        </Card>
      )}
      {tab === 'materials' && <MaterialsTab courseId={id} role={role} onProgress={reloadProgress} />}
      {tab === 'assignments' && <AssignmentsTab courseId={id} role={role} onProgress={reloadProgress} />}
      {tab === 'students' && <StudentsTab courseId={id} />}

      {editing && <CourseFormModal course={course} categories={cats?.categories || []} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload(); }} />}
      {deleting && (
        <ConfirmModal message={`Xóa khóa học "${course.title}"? Toàn bộ tài liệu, bài tập, bài nộp và ghi danh sẽ bị xóa vĩnh viễn.`} loading={busy} onConfirm={remove} onClose={() => setDeleting(false)} />
      )}
    </>
  );
}
