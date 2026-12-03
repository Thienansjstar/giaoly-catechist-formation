/**
 * Compares strings with embedded numbers numerically: "Lop 2" < "Lop 9" <
 * "Lop 10". A plain string compare reads one character at a time and would put
 * "Lop 10" and "Lop 11" directly after "Lop 1".
 */
export function naturalCompare(a: string, b: string): number {
  const parts = (s: string): Array<[number, string]> => {
    const out: Array<[number, string]> = [];
    String(s)
      .toLowerCase()
      .replace(/(\d+)|(\D+)/g, (_, digits: string | undefined, rest: string | undefined) => {
        out.push([digits ? parseInt(digits, 10) : Infinity, rest ?? '']);
        return '';
      });
    return out;
  };

  const ax = parts(a);
  const bx = parts(b);
  while (ax.length && bx.length) {
    const an = ax.shift();
    const bn = bx.shift();
    if (!an || !bn) break;
    const diff = an[0] - bn[0] || an[1].localeCompare(bn[1]);
    if (diff) return diff;
  }
  return ax.length - bx.length;
}
