import { hasStandards, withoutStandards } from '../domain/standards.ts';
import type { Person } from '../domain/types.ts';

export const ROSTER_COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'class', label: 'Class' },
  { key: 'yearsExperience', label: 'Years of Experience' },
  { key: 'safeEnvironment', label: 'Safe Environment' },
  { key: 'standardsOfConduct', label: 'Standards of Conduct' },
  { key: 'catecheticalTraining', label: 'Catechetical Training' },
] as const;

export type RosterColumnKey = (typeof ROSTER_COLUMNS)[number]['key'];

/** Value a column sorts on. Three of the six are derived, not stored. */
export function sortValue(p: Person, key: RosterColumnKey): string | number {
  switch (key) {
    case 'name':
      return p.fullName;
    case 'class':
      return p.classes.join(', ');
    case 'yearsExperience':
      return p.yearsExperience ?? '';
    case 'safeEnvironment':
      return p.safeEnvironment ? 1 : 0;
    case 'standardsOfConduct':
      return hasStandards(p) ? 1 : 0;
    case 'catecheticalTraining':
      return withoutStandards(p.training).length;
  }
}
