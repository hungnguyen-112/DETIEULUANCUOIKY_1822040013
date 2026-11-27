// Bộ biểu tượng nét mảnh dùng chung (24x24, stroke theo màu chữ hiện tại).
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const make = (d) => function Icon({ size = 20, className = '' }) {
  return <svg {...base} width={size} height={size} className={className}>{d}</svg>;
};

export const IconCompass = make(<><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>);
export const IconNotebook = make(<><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 3v18M12.5 8h3M12.5 12h3" /></>);
export const IconPencil = make(<><path d="M4 20l1-4L16.5 4.5a2 2 0 0 1 3 3L8 19z" /><path d="m14.5 6.5 3 3" /></>);
export const IconUsers = make(<><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><path d="M16 5.2a3 3 0 0 1 0 5.6M18 14.8c1.8.7 3 2.4 3 5.2" /></>);
export const IconTag = make(<><path d="M3 12.5V4a1 1 0 0 1 1-1h8.5a1 1 0 0 1 .7.3l7.5 7.5a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 13.2a1 1 0 0 1-.3-.7z" /><circle cx="8" cy="8" r="1.2" /></>);
export const IconChart = make(<><path d="M4 20V4M4 20h16" /><rect x="8" y="11" width="3" height="6" rx=".6" /><rect x="14" y="7" width="3" height="10" rx=".6" /></>);
export const IconUser = make(<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" /></>);
export const IconLogout = make(<><path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M16 8l4 4-4 4M20 12H9" /></>);
export const IconMenu = make(<path d="M4 7h16M4 12h16M4 17h16" />);
export const IconClose = make(<path d="M6 6l12 12M18 6 6 18" />);
export const IconSearch = make(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></>);
export const IconPlus = make(<path d="M12 5v14M5 12h14" />);
export const IconCalendar = make(<><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M8 3v4M16 3v4M3.5 10h17" /></>);
export const IconBook = make(<><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5C4.7 20 4 19.3 4 18.5z" /><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z" /></>);
export const IconFile = make(<><path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7z" /><path d="M14 3v4h4" /></>);
export const IconPlay = make(<><circle cx="12" cy="12" r="9" /><path d="m10 8.5 5 3.5-5 3.5z" /></>);
export const IconCheck = make(<path d="m5 12.5 4.5 4.5L19 7.5" />);
export const IconDownload = make(<path d="M12 4v11m-4-4 4 4 4-4M5 20h14" />);

/** Logo: một quyển vở có gáy gáy lò xo. */
export function Logo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="5" y="3" width="22" height="26" rx="4" fill="var(--color-ink-600)" />
      <rect x="9" y="3" width="18" height="26" rx="3" fill="var(--color-ink-500)" />
      <path d="M13 11h9M13 16h9M13 21h6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M5 8h4M5 14h4M5 20h4M5 26h4" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".85" />
    </svg>
  );
}
