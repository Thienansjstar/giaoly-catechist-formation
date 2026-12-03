/** Formats an event's ISO date for display, or "Date TBD" when it has none. */
export function formatEventDate(d: string | null): string {
  if (!d) return 'Date TBD';
  // Pin to local midnight: a bare 'YYYY-MM-DD' parses as UTC and can display
  // as the previous day for anyone west of Greenwich.
  const dt = new Date(d + 'T00:00:00');
  if (isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}
