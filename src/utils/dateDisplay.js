export function extractYmd(value) {
  if (value == null || value === '') return null;
  const match = String(value).trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

export function formatDateDisplay(value, { shortYear = true } = {}) {
  if (value == null || value === '') return '';
  const ymd = extractYmd(value);
  if (ymd) {
    const [year, month, day] = ymd.split('-');
    return `${day}-${month}-${shortYear ? year.slice(-2) : year}`;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);

  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = String(parsed.getFullYear());
  return `${day}-${month}-${shortYear ? year.slice(-2) : year}`;
}
