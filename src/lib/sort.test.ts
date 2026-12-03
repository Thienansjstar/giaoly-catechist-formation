import { naturalCompare } from './sort.ts';
import { csvCell, toCsv } from './csv.ts';

describe('naturalCompare', () => {
  it('orders embedded numbers numerically, not lexically', () => {
    const classes = ['Lop 10', 'Lop 2', 'Lop 11', 'Lop 1', 'Lop 9'];
    expect([...classes].sort(naturalCompare)).toEqual([
      'Lop 1',
      'Lop 2',
      'Lop 9',
      'Lop 10',
      'Lop 11',
    ]);
    // The bug it exists to prevent:
    expect([...classes].sort()).not.toEqual(['Lop 1', 'Lop 2', 'Lop 9', 'Lop 10', 'Lop 11']);
  });

  it('is case-insensitive and handles names without numbers', () => {
    expect([' Binh', 'an', 'Chau'].map((s) => s.trim()).sort(naturalCompare)).toEqual([
      'an',
      'Binh',
      'Chau',
    ]);
  });
});

describe('csvCell', () => {
  it('quotes fields containing commas, quotes or newlines', () => {
    expect(csvCell('Tran, An')).toBe('"Tran, An"');
    expect(csvCell('He said "hi"')).toBe('"He said ""hi"""');
    expect(csvCell('two\nlines')).toBe('"two\nlines"');
  });

  it('leaves ordinary values alone', () => {
    expect(csvCell('Lesson Planning')).toBe('Lesson Planning');
    expect(csvCell(null)).toBe('');
    expect(csvCell(undefined)).toBe('');
  });

  it('defuses spreadsheet formula injection', () => {
    // Without the guard these execute on open in Excel and Sheets.
    expect(csvCell('=1+1')).toBe("'=1+1");
    expect(csvCell('+44 7700 900000')).toBe("'+44 7700 900000");
    expect(csvCell('-2')).toBe("'-2");
    expect(csvCell('@SUM(A1:A9)')).toBe("'@SUM(A1:A9)");
    // Quoting still applies on top of the prefix.
    expect(csvCell('=HYPERLINK("http://x","click")')).toBe(
      '"\'=HYPERLINK(""http://x"",""click"")"',
    );
  });

  it('preserves Vietnamese names unchanged', () => {
    expect(csvCell('Nguyễn Thị Hương')).toBe('Nguyễn Thị Hương');
  });
});

describe('toCsv', () => {
  it('joins rows with CRLF', () => {
    expect(toCsv([['Name', 'Class'], ['An', 'Lop 7']])).toBe('Name,Class\r\nAn,Lop 7');
  });
});
