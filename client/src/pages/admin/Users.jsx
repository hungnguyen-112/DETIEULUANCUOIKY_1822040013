import { useEffect, useState } from 'react';
import api, { errorMessage } from '../../api/client.js';
import { Badge, Button, Card, ConfirmModal, EmptyState, ErrorBox, Loading, PageHeader, inputClass } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { formatDate, roleLabel } from '../../utils/format.js';

export default function Users() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [role, setRole] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDq(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  const { data, loading, error, reload } = useFetch('/admin/users', { ...(dq ? { q: dq } : {}), ...(role ? { role } : {}) });

  const call = async (fn, okMsg) => {
    try {
      await fn();
      toast.success(okMsg);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async () => {
    setBusy(true);
    await call(() => api.delete(`/admin/users/${deleting.id}`), 'Đã xóa người dùng');
    setBusy(false);
    setDeleting(null);
  };

  return (
    <>
      <PageHeader title="Quản lý người dùng" subtitle="Khóa/mở khóa tài khoản và đổi vai trò — có hiệu lực ngay lập tức" />
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_14rem]">
        <input type="search" aria-label="Tìm người dùng" placeholder="Tìm theo tên hoặc email…" className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Lọc vai trò" className={inputClass} value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">Mọi vai trò</option>
          {Object.entries(roleLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.users.length === 0 ? <EmptyState title="Không có người dùng phù hợp" /> : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="border-b border-ink-100 bg-ink-50 text-xs font-semibold text-slate-600">
              <tr><th className="px-4 py-3">Người dùng</th><th className="px-4 py-3">Vai trò</th><th className="px-4 py-3">Trạng thái</th><th className="px-4 py-3">Ngày tạo</th><th className="px-4 py-3 text-right">Thao tác</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.users.map((u) => {
                const self = u.id === me.id;
                return (
                  <tr key={u.id}>
                    <td className="px-4 py-3"><div className="font-medium text-ink-950">{u.name}</div><div className="text-xs text-slate-500">{u.email}</div></td>
                    <td className="px-4 py-3">
                      <select aria-label={`Vai trò của ${u.name}`} disabled={self} className="rounded-lg border-0 py-1 text-sm ring-1 ring-slate-300 disabled:bg-slate-100" value={u.role}
                        onChange={(e) => call(() => api.put(`/admin/users/${u.id}/role`, { role: e.target.value }), 'Đã đổi vai trò')}>
                        {Object.entries(roleLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3"><Badge color={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Hoạt động' : 'Đã khóa'}</Badge></td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="secondary" disabled={self} onClick={() => call(() => api.put(`/admin/users/${u.id}/status`, { isActive: !u.isActive }), u.isActive ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản')}>{u.isActive ? 'Khóa' : 'Mở khóa'}</Button>
                        <Button size="sm" variant="ghost" disabled={self} onClick={() => setDeleting(u)}>Xóa</Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
      {deleting && <ConfirmModal message={`Xóa người dùng "${deleting.name}"? Các khóa học họ tạo cùng bài nộp, ghi danh của họ cũng bị xóa.`} loading={busy} onConfirm={remove} onClose={() => setDeleting(null)} />}
    </>
  );
}
