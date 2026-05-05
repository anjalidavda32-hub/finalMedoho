/**
 * Calendar bucket date for lab billing grouping (matches Lab Billing page).
 * @param {string|number|Date} value
 * @returns {string} YYYY-MM-DD
 */
export function toIsoDateForLabInvoice(value) {
  if (!value) return new Date().toISOString().split('T')[0];
  const d = new Date(value);
  if (!Number.isNaN(d.getTime())) return d.toISOString().split('T')[0];
  const raw = String(value);
  const m = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : new Date().toISOString().split('T')[0];
}

function fnv1aHash8Hex(groupKey) {
  let h = 2166136261;
  const s = String(groupKey || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 8);
}

/**
 * Stable lab invoice id for a patient+day group. Does not embed patient id text
 * (only date + deterministic hash of internal group key).
 * @param {string} groupKey e.g. `${patientKey}__${yyyy-mm-dd}`
 * @param {string} bucketDateYyyyMmDd
 * @returns {string} e.g. LAB-20250504-a1b2c3d4
 */
export function buildLabGroupedInvoiceId(groupKey, bucketDateYyyyMmDd) {
  const ymd = String(bucketDateYyyyMmDd || '')
    .replaceAll('-', '')
    .slice(0, 8);
  const dateDigits = ymd.length === 8 ? ymd : '00000000';
  return `LAB-${dateDigits}-${fnv1aHash8Hex(groupKey)}`;
}
