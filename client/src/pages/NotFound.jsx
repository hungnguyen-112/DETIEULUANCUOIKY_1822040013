import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="grid min-h-[50vh] place-items-center text-center">
      <div>
        <div className="text-6xl font-bold text-ink-600">404</div>
        <p className="mt-2 text-slate-600">Không tìm thấy trang bạn yêu cầu.</p>
        <Link to="/courses" className="mt-4 inline-block font-medium text-ink-600 hover:underline">Về trang khóa học</Link>
      </div>
    </div>
  );
}
