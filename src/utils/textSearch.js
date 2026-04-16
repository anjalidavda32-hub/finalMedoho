/**
 * Multi-word search: every whitespace-separated token must appear in the haystack (substring, case-insensitive).
 * Handles extra spaces in the query and order-independent matching across a single combined string.
 * Empty / whitespace-only query matches everything.
 */
export function matchesMultiWordQuery(haystack, query) {
  const q = String(query ?? '').trim();
  if (!q) return true;
  const hay = String(haystack ?? '')
    .toLowerCase()
    .normalize('NFC');
  const tokens = q
    .toLowerCase()
    .normalize('NFC')
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return true;
  return tokens.every((t) => hay.includes(t));
}
