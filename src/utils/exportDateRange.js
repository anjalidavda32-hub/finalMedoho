/**
 * Rolling windows ending today (local): 7 / 30 / 365 days inclusive.
 * `all` includes every record (no date window).
 */
export const EXPORT_MODAL_OPTIONS = [
  { value: 'all', label: 'All Time Records' },
  { value: '1w', label: 'Past 7 Days' },
  { value: '1m', label: 'Past 30 Days' },
  { value: '1y', label: 'Past 1 Year' },
];

/** @deprecated use EXPORT_MODAL_OPTIONS; kept for any external imports */
export const EXPORT_DATE_RANGE_OPTIONS = EXPORT_MODAL_OPTIONS.filter((o) => o.value !== 'all');

/**
 * Parse common record date shapes (ISO YYYY-MM-DD, locale strings like "3 Apr 2026").
 */
export function parseRecordDate(value) {
  if (value == null || value === '') return null;
  if (value instanceof Date) {
    const d = new Date(value.getTime());
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const s = String(value).trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]) - 1;
    const day = Number(iso[3]);
    const d = new Date(y, m, day);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const t = Date.parse(s);
  if (!Number.isNaN(t)) return new Date(t);
  return null;
}

export function getExportRangeBounds(preset) {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const start = new Date();
  if (preset === '1w') start.setDate(start.getDate() - 7);
  else if (preset === '1m') start.setDate(start.getDate() - 30);
  else if (preset === '1y') start.setDate(start.getDate() - 365);
  else start.setDate(start.getDate() - 30);
  start.setHours(0, 0, 0, 0);
  return { start, end };
}

export function isDateInExportRange(dateValue, preset) {
  if (preset === 'all') return true;
  const d = parseRecordDate(dateValue);
  if (!d) return false;
  const { start, end } = getExportRangeBounds(preset);
  return d >= start && d <= end;
}

export function exportRangeLabel(preset) {
  const opt = EXPORT_MODAL_OPTIONS.find((o) => o.value === preset);
  return opt ? opt.label.replace(/\s+/g, '_') : 'Range';
}
