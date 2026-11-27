import { Link } from 'react-router-dom';
import { Badge, Card, EmptyState, ErrorBox, Loading, PageHeader, PenScore } from '../components/ui.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { formatDate } from '../utils/format.js';

export default function MyGrades() {
  const { data, loading, error, reload } = useFetch('/my/grades');
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const graded = data.grades.filter((g) => g.gradedAt);
  // Điểm trung bình quy về phần trăm theo điểm tối đa từng bài.
  const avg = graded.length ? Math.round(graded.reduce((sum, g) => sum + (g.score / g.assignment.maxScore) * 100, 0) / graded.length) : null;

  return (
    <>
      <PageHeader title="Điểm của tôi" subtitle="Kết quả các bài tập đã nộp" />
      {avg !== null && (
        <Card className="mb-6 inline-flex min-w-56 items-center gap-5">
          <span className="pen-score text-6xl">{avg}%</span>
          <span className="text-sm leading-snug text-slate-600">Điểm trung bình<br />{graded.length} bài đã chấm</span>
        </Card>
      )}
      {data.grades.length === 0 ? (
        <EmptyState title="Bạn chưa nộp bài tập nào" />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-ink-100 bg-ink-50 text-xs font-semibold text-slate-600">
              <tr><th className="px-4 py-3">Bài tập</th><th className="px-4 py-3">Khóa học</th><th className="px-4 py-3">Nộp lúc</th><th className="px-4 py-3">Điểm</th><th className="px-4 py-3">Nhận xét</th></tr>
            </thead>
            <tbody className="divide-y divide-ink-50">
              {data.grades.map((g) => (
                <tr key={g.id}>
                  <td className="px-4 py-3 font-medium text-ink-950">{g.assignment.title}</td>
                  <td className="px-4 py-3"><Link className="text-ink-600 hover:underline" to={`/courses/${g.assignment.course.id}`}>{g.assignment.course.title}</Link></td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(g.submittedAt)}</td>
                  <td className="px-4 py-3">{g.gradedAt ? <PenScore score={g.score} max={g.assignment.maxScore} /> : <Badge color="amber">Chờ chấm</Badge>}</td>
                  <td className="px-4 py-3 text-slate-600">{g.feedback || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
