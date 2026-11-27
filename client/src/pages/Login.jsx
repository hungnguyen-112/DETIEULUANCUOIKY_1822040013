import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from '../api/client.js';
import { Logo } from '../components/icons.jsx';
import { Button, Field, inputClass } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/courses" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form.email, form.password);
      navigate(location.state?.from?.pathname || '/courses', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Đăng nhập" subtitle="Chào mừng bạn quay lại LMS">
      <form onSubmit={submit} className="space-y-4">
        {error && <div role="alert" className="rounded-lg bg-pen-50 p-3 text-sm text-pen-700">{error}</div>}
        <Field label="Email" htmlFor="email">
          <input id="email" type="email" required autoComplete="email" className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Mật khẩu" htmlFor="password">
          <input id="password" type="password" required autoComplete="current-password" className={inputClass} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <Button type="submit" loading={busy} className="w-full">Đăng nhập</Button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">
        Chưa có tài khoản? <Link to="/register" className="font-medium text-ink-600 hover:underline">Đăng ký</Link>
      </p>
    </AuthShell>
  );
}

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Bên trái: tờ bài làm mẫu có điểm chấm bằng bút đỏ */}
      <aside className="relative hidden overflow-hidden border-r border-ink-100 bg-ink-50 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="flex items-center gap-2.5">
          <Logo size={38} />
          <span className="font-display text-2xl font-bold text-ink-950">LMS</span>
        </div>
        <div className="relative mx-auto w-full max-w-md -rotate-1 rounded-sm bg-white px-9 pb-10 pt-9 shadow-[0_18px_40px_-20px_rgb(23_40_89/0.45)] before:absolute before:inset-y-0 before:left-7 before:w-px before:bg-pen-300">
          <p className="pl-5 font-pen text-lg text-ink-700">Bài 3: Phương trình bậc hai</p>
          <div className="mt-4 space-y-[26px] pl-5 font-pen text-[19px] leading-[26px] text-ink-800">
            <p>Δ = b² − 4ac = 25 − 24 = 1</p>
            <p>x₁ = (5 + 1) / 2 = 3</p>
            <p>x₂ = (5 − 1) / 2 = 2</p>
            <p>Vậy S = {'{'}2; 3{'}'}</p>
          </div>
          <div className="absolute -right-6 -top-7 grid h-24 w-36 place-items-center">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 150 100" fill="none" aria-hidden="true">
              <ellipse className="pen-stroke" pathLength="1" cx="75" cy="50" rx="62" ry="38" stroke="var(--color-pen-600)" strokeWidth="3" strokeLinecap="round" transform="rotate(-8 75 50)" />
            </svg>
            <span className="pen-score relative text-6xl" style={{ transform: 'rotate(-8deg)' }}>10</span>
          </div>
        </div>
        <p className="max-w-sm font-display text-2xl font-semibold leading-snug text-ink-900">Học, nộp bài và xem điểm ở cùng một nơi.</p>
      </aside>

      <div className="grid place-items-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-7 lg:hidden"><Logo size={40} /></div>
          <h1 className="font-display text-3xl font-bold text-ink-950">{title}</h1>
          <p className="mb-7 mt-1.5 text-sm text-slate-600">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
