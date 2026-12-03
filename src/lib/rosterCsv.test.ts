import { describe, expect, it } from 'vitest';
import { rosterCsvRows } from './rosterCsv.ts';
import { toCsv } from './csv.ts';
import { STANDARDS_TITLE } from '../domain/standards.ts';
import type { Person } from '../domain/types.ts';

const p = (over: Partial<Person>): Person => ({
  id: 'x', legacyNum: 1, firstName: 'A', middleName: null, lastName: 'B', fullName: 'A B',
  roles: ['Catechist'], classes: [], training: [], safeEnvironment: false,
  yearsExperience: null, ...over,
});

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
