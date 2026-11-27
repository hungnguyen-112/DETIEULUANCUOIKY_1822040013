import { useEffect } from 'react';
import { IconClose } from './icons.jsx';

const variants = {
  primary: 'bg-ink-600 text-white hover:bg-ink-700 active:bg-ink-800 disabled:bg-ink-300',
  secondary: 'bg-white text-ink-800 ring-1 ring-ink-200 hover:bg-ink-50 disabled:text-slate-400',
  danger: 'bg-pen-600 text-white hover:bg-pen-700 disabled:bg-pen-300',
  ghost: 'text-slate-600 hover:bg-ink-50 hover:text-ink-800 disabled:text-slate-400',
};

export function Button({ variant = 'primary', size = 'md', className = '', loading = false, children, ...props }) {
  const sizes = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-4 py-2 text-sm';
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors disabled:cursor-not-allowed ${sizes} ${variants[variant]} ${className}`}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

export function Spinner({ className = 'h-6 w-6' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
      <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="opacity-75" />
    </svg>
  );
}

export function Loading({ label = 'Đang tải…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-ink-600" role="status">
      <Spinner /> <span className="text-slate-600">{label}</span>
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="rounded-lg border border-pen-200 bg-pen-50 p-4 text-sm text-pen-700" role="alert">
      {message}
      {onRetry && <button onClick={onRetry} className="ml-3 font-semibold underline underline-offset-2">Thử lại</button>}
    </div>
  );
}

export function EmptyState({ title, hint, action }) {
  return (
    <div className="rounded-lg border border-dashed border-ink-200 bg-white/70 px-6 py-12 text-center">
      <p className="font-display text-lg font-semibold text-ink-900">{title}</p>
      {hint && <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Card({ className = '', children }) {
  return <div className={`rounded-lg border border-ink-100 bg-white p-5 shadow-[0_1px_0_var(--color-ink-100)] ${className}`}>{children}</div>;
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink-950">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-xl text-sm text-slate-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const badgeColors = {
  slate: 'bg-slate-100 text-slate-700',
  green: 'bg-emerald-100 text-emerald-800',
  red: 'bg-pen-100 text-pen-700',
  amber: 'bg-amber-100 text-amber-800',
  indigo: 'bg-ink-100 text-ink-800',
};
export function Badge({ color = 'slate', children }) {
  return <span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${badgeColors[color]}`}>{children}</span>;
}

/** Điểm số viết tay bằng bút đỏ, ví dụ 9/10. */
export function PenScore({ score, max, size = 'md' }) {
  return (
    <span className={`pen-score whitespace-nowrap ${size === 'lg' ? 'text-4xl' : 'text-2xl'}`}>
      {score}<span className="mx-0.5 opacity-70">/</span>{max}
    </span>
  );
}

export function ProgressBar({ percent = 0, label }) {
  return (
    <div>
      {label && <div className="mb-1 flex justify-between text-xs text-slate-600"><span>{label}</span><span className="font-semibold text-ink-800">{percent}%</span></div>}
      <div className="h-2 overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full transition-all ${percent >= 100 ? 'bg-emerald-600' : 'bg-ink-600'}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function Field({ label, error, hint, children, htmlFor }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-ink-900">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p className="mt-1 text-xs text-pen-600">{error}</p>}
    </div>
  );
}

export const inputClass =
  'block w-full rounded-md border-0 bg-white px-3 py-2 text-sm text-ink-950 ring-1 ring-ink-200 placeholder:text-slate-400 focus:ring-2 focus:ring-ink-500 disabled:bg-slate-100';

export function Modal({ title, onClose, children, wide = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/50 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`max-h-[92vh] w-full overflow-y-auto rounded-t-xl border-t-4 border-ink-600 bg-white p-5 shadow-xl sm:rounded-xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-ink-950">{title}</h2>
          <button onClick={onClose} aria-label="Đóng" className="rounded p-1 text-slate-400 hover:bg-ink-50 hover:text-ink-700"><IconClose size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmModal({ title = 'Xác nhận', message, confirmLabel = 'Xóa', loading, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-slate-600">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Hủy</Button>
        <Button variant="danger" loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}
