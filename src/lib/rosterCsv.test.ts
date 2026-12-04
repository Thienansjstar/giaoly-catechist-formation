import { describe, expect, it, vi } from 'vitest';
import { downloadCsv } from './csv.ts';
import { rosterCsvRows } from './rosterCsv.ts';
import { toCsv } from './csv.ts';
import { STANDARDS_TITLE } from '../domain/standards.ts';
import { makePerson } from '../test/fixtures.ts';

const p = makePerson;

describe('rosterCsvRows', () => {
  const people = [
    p({ id: '1', fullName: 'An Tran', classes: ['Lop 2'], training: ['Co-Teaching', STANDARDS_TITLE] }),
    p({ id: '2', fullName: 'Binh Le', classes: ['Lop 10'], training: ['Lesson Planning'] }),
  ];

  it('is a grid: one column per training, X where credited', () => {
    const [header, ...rows] = rosterCsvRows(people, []);
    // A column per training means a spreadsheet can filter by one training,
    // which a comma-joined cell would not allow.
    expect(header).toEqual([
      'Name', 'Class', 'Role(s)', 'Years of Experience', 'Safe Environment',
      'Standards of Conduct', 'Co-Teaching', 'Lesson Planning',
    ]);
    expect(rows[0]).toEqual(['An Tran', 'Lop 2', 'Catechist', '', 'No', 'X', 'X', '']);
    expect(rows[1]).toEqual(['Binh Le', 'Lop 10', 'Catechist', '', 'No', '', '', 'X']);
  });

  it('gives Standards of Conduct its own column, not a training one', () => {
    const [header] = rosterCsvRows(people, []);
    expect(header).toContain('Standards of Conduct');
    expect(header).not.toContain(STANDARDS_TITLE);
  });

  it('includes event titles nobody has been credited with yet', () => {
    const [header] = rosterCsvRows(people, [
      { id: 'e1', title: 'Brand New Session', eventDate: null, description: null, attendeeIds: [] },
    ]);
    expect(header).toContain('Brand New Session');
  });

  it('escapes a name that would otherwise execute as a formula', () => {
    const csv = toCsv(rosterCsvRows([p({ fullName: '=cmd|calc' })], []));
    expect(csv).toContain("'=cmd|calc");
  });
});

describe('downloadCsv', () => {
  it('prepends a UTF-8 BOM, which is what stops Excel mangling Vietnamese names', async () => {
    // Verified here rather than in the browser: reading a Blob's raw bytes
    // from page script is blocked, and Blob.text() strips a leading BOM per
    // spec -- so an end-to-end check would report "no BOM" either way.
    const parts: BlobPart[][] = [];
    const RealBlob = globalThis.Blob;
    vi.stubGlobal(
      'Blob',
      class extends RealBlob {
        constructor(p: BlobPart[], o?: BlobPropertyBag) {
          super(p, o);
          parts.push(p);
        }
      },
    );
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:x', revokeObjectURL: () => {} });

    downloadCsv('test.csv', 'Name\r\nNguyen');

    expect(parts[0]?.[0]).toBe('\uFEFFName\r\nNguyen');
    expect(String(parts[0]?.[0]).charCodeAt(0)).toBe(0xfeff);
    vi.unstubAllGlobals();
  });
});
