export const inr = (n) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export function formatIpdDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
}

export function formatIpdDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const date = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  return `${date}, ${time}`;
}

export function daysAgo(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = Math.floor((Date.now() - d.getTime()) / 86400000);
  return `${diff} day(s) ago`;
}

export function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '—';
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase();
}

export const BED_STATUS_STYLES = {
  available: {
    card: 'bg-emerald-50 border-emerald-200',
    text: 'text-emerald-800',
    dot: 'bg-emerald-500',
    label: 'Available',
  },
  occupied: {
    card: 'bg-rose-50 border-rose-200',
    text: 'text-rose-900',
    dot: 'bg-rose-500',
    label: 'Occupied',
  },
  reserved: {
    card: 'bg-amber-50 border-amber-200',
    text: 'text-amber-900',
    dot: 'bg-amber-500',
    label: 'Reserved',
  },
  cleaning: {
    card: 'bg-sky-50 border-sky-200',
    text: 'text-sky-900',
    dot: 'bg-sky-500',
    label: 'Cleaning',
  },
};

export const inputClass =
  'w-full border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-sm text-[#1E293B] bg-white focus:outline-none focus:ring-2 focus:ring-brand-start/20 focus:border-brand-start';

export const labelClass =
  'block text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5';
