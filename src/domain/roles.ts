import type { Coordinator, Person } from './types.ts';

/** Display name -> `roles.id` slug. The database stores the slug. */
export const ROLE_SLUGS: Readonly<Record<string, string>> = {
  'Assistant Catechist': 'assistant_catechist',
  Catechist: 'catechist',
  'Class Coordinator': 'class_coordinator',
  'Program Coordinator': 'program_coordinator',
  'Catechist Mentor': 'catechist_mentor',
  'Administrative Volunteer': 'administrative_volunteer',
  'Tech Admin': 'tech_admin',
};

export const ALL_ROLE_OPTIONS: readonly string[] = Object.keys(ROLE_SLUGS);

/** Roles that grant edit rights over OTHER people. */
export const UNRESTRICTED_ROLES: readonly string[] = ['Program Coordinator', 'Tech Admin'];

/**
 * Roles whose grant or removal requires unrestricted access.
 *
 * Must stay in step with the `privileged` array inside the database function
 * `set_person_roles` (migration 20261123103644). The database is the real
 * boundary; this list only keeps the UI from offering a save that is certain
 * to be refused.
 *
 * Class Coordinator is included deliberately: granting it is lateral rather
 * than vertical escalation, but it still widens the admin circle.
 */
export const PRIVILEGED_ROLE_OPTIONS: readonly string[] = [
  'Class Coordinator',
  'Program Coordinator',
  'Tech Admin',
];

export function toRoleIds(displayNames: readonly string[]): string[] {
  return displayNames.map((n) => ROLE_SLUGS[n]).filter((id): id is string => Boolean(id));
}

export function isUnrestricted(roleNames: readonly string[]): boolean {
  return roleNames.some((r) => UNRESTRICTED_ROLES.includes(r));
}

export function isTechAdmin(coordinator: Coordinator | null): boolean {
  return Boolean(coordinator?.roles.includes('Tech Admin'));
}

/**
 * Whether the signed-in user may edit this person. Mirrors the database's
 * `can_edit_person`, and exists only so the UI can say so before a save is
 * attempted — it is not the security boundary.
 */
export function canEdit(coordinator: Coordinator | null, person: Person): boolean {
  if (!coordinator) return false;
  if (coordinator.unrestricted) return true;
  return person.classes.some((c) => coordinator.classes.includes(c));
}
