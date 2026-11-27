import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { roleLabel } from '../utils/format.js';
import { IconChart, IconClose, IconCompass, IconLogout, IconMenu, IconNotebook, IconPencil, IconTag, IconUser, IconUsers, Logo } from './icons.jsx';

const linksByRole = {
  student: [['/courses', 'Tất cả khóa học', IconCompass], ['/my-courses', 'Khóa học của tôi', IconNotebook], ['/my-grades', 'Điểm của tôi', IconPencil]],
  teacher: [['/courses', 'Tất cả khóa học', IconCompass], ['/my-courses', 'Khóa học của tôi', IconNotebook]],
  admin: [['/courses', 'Khóa học', IconCompass], ['/admin/users', 'Người dùng', IconUsers], ['/admin/categories', 'Danh mục', IconTag], ['/admin/stats', 'Thống kê', IconChart]],
};

const initials = (name = '') => name.trim().split(/\s+/).slice(-2).map((w) => w[0]).join('').toUpperCase();

function NavList({ links, onNavigate }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Điều hướng chính">
      {links.map(([to, label, Icon]) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? 'bg-ink-600 text-white' : 'text-slate-600 hover:bg-ink-50 hover:text-ink-800'}`
          }
        >
          <Icon size={18} /> {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const links = linksByRole[user.role];
  const signOut = () => { logout(); navigate('/login'); };

  const account = (
    <div className="border-t border-ink-100 pt-4">
      <Link to="/profile" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-md p-2 hover:bg-ink-50">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-100 text-sm font-semibold text-ink-800">{initials(user.name)}</span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-semibold text-ink-950">{user.name}</span>
          <span className="block text-xs text-slate-500">{roleLabel[user.role]}</span>
        </span>
      </Link>
      <button onClick={signOut} className="mt-1 flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-pen-50 hover:text-pen-700">
        <IconLogout size={18} /> Đăng xuất
      </button>
    </div>
  );

  return (
    <div className="min-h-screen md:pl-64">
      {/* Menu dọc trên máy tính: đường đỏ bên phải giống lề vở */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-ink-100 bg-white px-4 py-5 before:absolute before:inset-y-0 before:right-1.5 before:w-px before:bg-pen-300 md:flex">
        <Link to="/courses" className="mb-8 flex items-center gap-2.5 px-2">
          <Logo size={34} />
          <span className="font-display text-xl font-bold text-ink-950">LMS</span>
        </Link>
        <NavList links={links} />
        <div className="mt-auto">{account}</div>
      </aside>

      {/* Thanh trên điện thoại */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink-100 bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <Link to="/courses" className="flex items-center gap-2">
          <Logo size={30} />
          <span className="font-display text-lg font-bold text-ink-950">LMS</span>
        </Link>
        <button className="rounded-md p-2 text-ink-800 hover:bg-ink-50" onClick={() => setOpen(!open)} aria-label="Mở menu" aria-expanded={open}>
          {open ? <IconClose /> : <IconMenu />}
        </button>
      </header>
      {open && (
        <div className="fixed inset-x-0 top-[57px] z-20 max-h-[calc(100vh-57px)] overflow-y-auto border-b border-ink-100 bg-white px-4 pb-4 pt-3 shadow-lg md:hidden">
          <NavList links={links} onNavigate={() => setOpen(false)} />
          <div className="mt-3">{account}</div>
        </div>
      )}

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10"><Outlet /></main>
    </div>
  );
}
