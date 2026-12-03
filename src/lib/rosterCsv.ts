import { downloadCsv, toCsv } from './csv.ts';
import { hasStandards, withoutStandards } from '../domain/standards.ts';
import { naturalCompare } from './sort.ts';
import type { Person, TrainingEvent } from '../domain/types.ts';

/**
 * Exports a grid, not a list: one row per catechist, one column per training
 * title, with an X where they have been credited. A spreadsheet can then be
 * sorted or filtered by any single training, which a column of comma-joined
 * titles would not allow.
 */
export function rosterCsvRows(
  people: readonly Person[],
  events: readonly TrainingEvent[],
): string[][] {
  const titles = withoutStandards([
    ...new Set([...people.flatMap((p) => p.training), ...events.map((e) => e.title)]),
  ]).sort(naturalCompare);

  const header = [
    'Name',
    'Class',
    'Role(s)',
    'Years of Experience',
    'Safe Environment',
    'Standards of Conduct',
    ...titles,
  ];

  const rows = people.map((p) => {
    const completed = new Set(p.training);
    return [
      p.fullName,
      p.classes.join(', '),
      p.roles.join(', '),
      p.yearsExperience ?? '',
      p.safeEnvironment ? 'Yes' : 'No',
      hasStandards(p) ? 'X' : '',
      ...titles.map((t) => (completed.has(t) ? 'X' : '')),
    ];
  });

  return [header, ...rows];
}

export function exportRoster(
  people: readonly Person[],
  events: readonly TrainingEvent[],
): number {
  if (!people.length) return 0;
  const stamp = new Date().toISOString().slice(0, 10);
  downloadCsv(`catechists-${stamp}.csv`, toCsv(rosterCsvRows(people, events)));
  return people.length;
}
