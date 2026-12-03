import type { Person } from './types.ts';
import { naturalCompare } from '../lib/sort.ts';

/**
 * Standards of Conduct is stored as an ordinary training credit — the event
 * and its attendance are what write it — but it reads as a yes/no per
 * catechist rather than a session attended, so it gets its own roster column.
 *
 * Everywhere that lists "training" must leave it out, or it appears twice.
 */
export const STANDARDS_TITLE = 'Catechist Standards of Conduct';

export function hasStandards(person: Pick<Person, 'training'>): boolean {
  return person.training.includes(STANDARDS_TITLE);
}

export function withoutStandards(training: readonly string[]): string[] {
  return training.filter((t) => t !== STANDARDS_TITLE);
}

/**
 * The training picker edits a copy with no Standards entry, so it has to go
 * back in before saving — otherwise the save would read as "remove it".
 */
export function withStandards(
  list: readonly string[],
  person: Pick<Person, 'training'>,
): string[] {
  return hasStandards(person) ? [...list, STANDARDS_TITLE].sort(naturalCompare) : [...list];
}
