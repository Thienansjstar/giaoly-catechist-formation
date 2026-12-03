/**
 * Quotes a CSV field per RFC 4180, and defuses spreadsheet formula injection.
 *
 * A value beginning `=`, `+`, `-` or `@` is executed as a formula when the
 * file is opened in Excel or Sheets. Roster values are typed by people, so a
 * name or a training title can start with one. Prefixing with an apostrophe
 * makes the cell literal text; spreadsheets strip the apostrophe on display.
 */
export function csvCell(value: unknown): string {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: readonly (readonly unknown[])[]): string {
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

/**
 * The BOM is what makes Excel read the file as UTF-8. Without it the
 * Vietnamese names come out mangled.
 */
export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
