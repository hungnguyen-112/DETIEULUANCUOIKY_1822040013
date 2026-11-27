import { Card, ErrorBox, Loading, PageHeader } from '../../components/ui.jsx';
import { useFetch } from '../../hooks/useFetch.js';

export default function Stats() {
  const { data, loading, error, reload } = useFetch('/admin/stats');
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const s = data.stats;
  const items = [
    ['Người dùng', s.users.total, `${s.users.student} sinh viên, ${s.users.teacher} giảng viên, ${s.users.admin} quản trị`],
    ['Khóa học', s.courses],
    ['Lượt ghi danh', s.enrollments],
    ['Bài tập', s.assignments],
    ['Bài nộp', s.submissions],
  ];
  return (
    <>
      <PageHeader title="Thống kê hệ thống" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(([label, value, hint]) => (
          <Card key={label}>
            <div className="text-sm font-medium text-slate-600">{label}</div>
            <div className="mt-1 font-display text-4xl font-bold text-ink-700">{value}</div>
            {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
          </Card>
        ))}
      </div>
    </>
  );
}
