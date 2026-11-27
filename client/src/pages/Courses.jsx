import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import CourseCard from '../components/CourseCard.jsx';
import CourseFormModal from '../components/CourseFormModal.jsx';
import { Button, EmptyState, ErrorBox, Loading, PageHeader, inputClass } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useFetch } from '../hooks/useFetch.js';

/** Dùng cho cả "Tất cả khóa học" (mine=false) và "Khóa học của tôi" (mine=true). */
export default function Courses({ mine = false }) {
  const { user } = useAuth();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [category, setCategory] = useState('');
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  const params = { ...(mine ? { scope: 'mine' } : {}), ...(debouncedQ ? { q: debouncedQ } : {}), ...(category ? { category } : {}) };
  const { data, loading, error, reload } = useFetch('/courses', params);
  const { data: cats } = useFetch('/categories');

  const enroll = async (course) => {
    setBusyId(course.id);
    try {
      await api.post(`/courses/${course.id}/enroll`);
      toast.success(`Đã ghi danh "${course.title}"`);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const title = mine ? (user.role === 'teacher' ? 'Khóa học của tôi' : 'Khóa học đã ghi danh') : 'Khám phá khóa học';
  const canCreate = user.role === 'teacher';

  return (
    <>
      <PageHeader
        title={title}
        subtitle={mine ? undefined : 'Tìm kiếm và ghi danh các khóa học đang mở'}
        actions={canCreate && <Button onClick={() => setCreating(true)}>+ Tạo khóa học</Button>}
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_16rem]">
        <input type="search" aria-label="Tìm kiếm khóa học" placeholder="Tìm theo tên hoặc mô tả…" className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Lọc theo danh mục" className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Tất cả danh mục</option>
          {cats?.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.courses.length === 0 ? (
        <EmptyState
          title={mine ? 'Bạn chưa có khóa học nào' : 'Không tìm thấy khóa học phù hợp'}
          hint={mine && user.role === 'student' ? 'Hãy ghi danh một khóa học để bắt đầu học.' : undefined}
          action={mine && user.role === 'student' ? <Link to="/courses" className="text-sm font-medium text-ink-600 hover:underline">Khám phá khóa học</Link> : undefined}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.courses.map((c) => (
            <CourseCard
              key={c.id}
              course={c}
              action={
                user.role === 'student' && !c.enrolled && c.status === 'open' ? (
                  <Button className="w-full" loading={busyId === c.id} onClick={() => enroll(c)}>Ghi danh</Button>
                ) : undefined
              }
            />
          ))}
        </div>
      )}

      {creating && <CourseFormModal categories={cats?.categories || []} onClose={() => setCreating(false)} onSaved={() => { setCreating(false); reload(); }} />}
    </>
  );
}
