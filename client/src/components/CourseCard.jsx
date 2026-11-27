import { Link } from 'react-router-dom';
import { coverFor } from '../utils/cover.js';
import { IconUser, IconUsers } from './icons.jsx';
import { Badge, ProgressBar } from './ui.jsx';

/** Thẻ khóa học thiết kế như bìa vở: dải màu kẻ ngang + nhãn dán tên danh mục. */
export default function CourseCard({ course, action }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-ink-100 bg-white shadow-[0_1px_0_var(--color-ink-100)] transition-shadow hover:shadow-[0_6px_18px_-8px_rgb(23_40_89/0.35)]">
      <div className="cover-lines relative h-20" style={{ backgroundColor: coverFor(course) }}>
        {course.category && (
          <span className="absolute bottom-3 left-4 rounded-sm bg-white px-2.5 py-1 text-xs font-semibold text-ink-900 shadow-sm">{course.category.name}</span>
        )}
        <span className="absolute right-3 top-3 flex gap-1.5">
          {course.status === 'closed' && <Badge color="amber">Đã đóng ghi danh</Badge>}
          {course.enrolled && <Badge color="green">Đã ghi danh</Badge>}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <Link to={`/courses/${course.id}`} className="font-display text-lg font-semibold leading-snug text-ink-950 hover:text-ink-600">{course.title}</Link>
        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">{course.description || 'Chưa có mô tả.'}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5"><IconUser size={14} /> {course.teacher?.name}</span>
          <span className="inline-flex items-center gap-1.5"><IconUsers size={14} /> {course.enrollmentCount} sinh viên</span>
        </div>
        {course.progress && (
          <div className="mt-4"><ProgressBar percent={course.progress.percent} label={`Tiến trình (${course.progress.completed}/${course.progress.total})`} /></div>
        )}
        {action && <div className="mt-4">{action}</div>}
      </div>
    </article>
  );
}
