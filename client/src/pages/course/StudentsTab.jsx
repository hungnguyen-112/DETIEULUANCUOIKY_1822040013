import { Card, EmptyState, ErrorBox, Loading, ProgressBar } from '../../components/ui.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { formatDate } from '../../utils/format.js';

export default function StudentsTab({ courseId }) {
  const { data, loading, error, reload } = useFetch(`/courses/${courseId}/students`);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (data.students.length === 0) return <EmptyState title="Chưa có sinh viên ghi danh" />;

  return (
    <Card className="overflow-x-auto p-0">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <thead className="border-b border-ink-100 bg-ink-50 text-xs font-semibold text-slate-600">
          <tr><th className="px-4 py-3">Sinh viên</th><th className="px-4 py-3">Ngày ghi danh</th><th className="w-56 px-4 py-3">Tiến trình</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {data.students.map((s) => (
            <tr key={s.id}>
              <td className="px-4 py-3"><div className="font-medium text-ink-950">{s.name}</div><div className="text-xs text-slate-500">{s.email}</div></td>
              <td className="px-4 py-3 text-slate-600">{formatDate(s.enrolledAt)}</td>
              <td className="px-4 py-3"><ProgressBar percent={s.progress?.percent ?? 0} label={`${s.progress?.completed ?? 0}/${s.progress?.total ?? 0}`} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
