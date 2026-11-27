import { useState } from 'react';
import api, { errorMessage } from '../api/client.js';
import { Button, Card, Field, PageHeader, inputClass } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { roleLabel } from '../utils/format.js';

export default function Profile() {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/auth/change-password', form);
      toast.success('Đã đổi mật khẩu');
      setForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Tài khoản" />
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <dl className="space-y-3 text-sm">
            <div><dt className="text-slate-500">Họ tên</dt><dd className="font-medium">{user.name}</dd></div>
            <div><dt className="text-slate-500">Email</dt><dd className="font-medium">{user.email}</dd></div>
            <div><dt className="text-slate-500">Vai trò</dt><dd className="font-medium">{roleLabel[user.role]}</dd></div>
          </dl>
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold text-ink-950">Đổi mật khẩu</h2>
          <form onSubmit={submit} className="space-y-4">
            {error && <div role="alert" className="rounded-lg bg-pen-50 p-3 text-sm text-pen-700">{error}</div>}
            <Field label="Mật khẩu hiện tại" htmlFor="cur"><input id="cur" type="password" required autoComplete="current-password" className={inputClass} value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} /></Field>
            <Field label="Mật khẩu mới" htmlFor="new" hint="Tối thiểu 8 ký tự"><input id="new" type="password" required minLength={8} autoComplete="new-password" className={inputClass} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} /></Field>
            <Button type="submit" loading={busy}>Đổi mật khẩu</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
