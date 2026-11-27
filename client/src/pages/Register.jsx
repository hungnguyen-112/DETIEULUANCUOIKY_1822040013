import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { errorMessage } from '../api/client.js';
import { Button, Field, inputClass } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { AuthShell } from './Login.jsx';

export default function Register() {
  const { register, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/courses" replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register(form);
      navigate('/courses', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Tạo tài khoản" subtitle="Bắt đầu học hoặc giảng dạy trên LMS">
      <form onSubmit={submit} className="space-y-4">
        {error && <div role="alert" className="rounded-lg bg-pen-50 p-3 text-sm text-pen-700">{error}</div>}
        <Field label="Họ và tên" htmlFor="name"><input id="name" required maxLength={100} className={inputClass} value={form.name} onChange={set('name')} /></Field>
        <Field label="Email" htmlFor="email"><input id="email" type="email" required autoComplete="email" className={inputClass} value={form.email} onChange={set('email')} /></Field>
        <Field label="Mật khẩu" htmlFor="password" hint="Tối thiểu 8 ký tự">
          <input id="password" type="password" required minLength={8} autoComplete="new-password" className={inputClass} value={form.password} onChange={set('password')} />
        </Field>
        <Field label="Bạn là" htmlFor="role">
          <select id="role" className={inputClass} value={form.role} onChange={set('role')}>
            <option value="student">Sinh viên</option>
            <option value="teacher">Giảng viên</option>
          </select>
        </Field>
        <Button type="submit" loading={busy} className="w-full">Đăng ký</Button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">
        Đã có tài khoản? <Link to="/login" className="font-medium text-ink-600 hover:underline">Đăng nhập</Link>
      </p>
    </AuthShell>
  );
}
