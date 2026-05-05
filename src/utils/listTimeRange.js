import { parseRecordDate } from './exportDateRange';

/**
 * Calendar bounds (local). Week = Mon 00:00 → Sun 23:59:59.
 * @param {'all'|'week'|'month'|'year'|'custom'} preset
 * @returns {{ start: Date, end: Date } | null}
 */
export function getListTimeRangeBounds(preset, customFrom, customTo) {
  if (preset === 'all') return null;

  const now = new Date();

  if (preset === 'week') {
    const start = new Date(now);
    const dow = start.getDay();
    const toMonday = dow === 0 ? -6 : 1 - dow;
    start.setDate(start.getDate() + toMonday);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  if (preset === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    return { start, end };
  }

  if (preset === 'year') {
    const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
    return { start, end };
  }

  if (preset === 'custom') {
    const fromStr = String(customFrom || '').trim();
    const toStr = String(customTo || '').trim();
    if (!fromStr || !toStr) return null;
    let start = parseRecordDate(fromStr);
    let end = parseRecordDate(toStr);
    if (!start || !end) return null;
    start = new Date(start);
    end = new Date(end);
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    if (start > end) {
      const t = start;
      start = end;
      end = t;
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
    }
    return { start, end };
  }

  return null;
}

export function isDateInListTimeRange(dateValue, preset, customFrom, customTo) {
  if (preset === 'all') return true;
  if (preset === 'custom') {
    const fromStr = String(customFrom || '').trim();
    const toStr = String(customTo || '').trim();
    if (!fromStr || !toStr) return true;
  }
  const bounds = getListTimeRangeBounds(preset, customFrom, customTo);
  if (!bounds) return false;
  const d = parseRecordDate(dateValue);
  if (!d) return false;
  return d >= bounds.start && d <= bounds.end;
}
