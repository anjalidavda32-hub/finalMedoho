import { isDateInExportRange, parseRecordDate } from '../../utils/exportDateRange';

/**
 * @param {Array} reports - full aggregated report list
 * @param {{ preset: string }} opts
 */
export function filterReportsForExport(reports, { preset }) {
  return reports.filter((r) => isDateInExportRange(r.date, preset));
}

/** For list filter: show only reports on this calendar day (ISO date string) */
export function reportMatchesListDate(report, listDateFilter) {
  if (!listDateFilter || !String(listDateFilter).trim()) return true;
  return report.date === listDateFilter;
}

export function formatReportDateForDisplay(isoDate) {
  if (!isoDate) return '';
  const d = parseRecordDate(isoDate);
  if (!d) return isoDate;
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
