import { supabase } from '../lib/supabase.ts';
import { assertNoError } from '../lib/errors.ts';
import { toRoleIds } from '../domain/roles.ts';

/**
 * The only way to write `person_roles` — that table has no write policy and
 * no write grants (migration 20261123103644). Everything goes through this
 * SECURITY DEFINER function, which:
 *
 *   - requires `can_edit_person()` on the target, and
 *   - diffs the requested set against the current one, requiring
 *     `has_unrestricted_access()` for any change that adds or removes a
 *     privileged role.
 *
 * Diffing is why an ordinary save still works for a Class Coordinator editing
 * someone who happens to hold an admin role: re-sending an unchanged role is
 * not a change, so it needs no privilege. It also makes this call idempotent
 * and atomic, unlike the delete-then-insert it replaced.
 *
 * Unlike a blocked UPDATE, a refusal here raises, so it arrives as `error`.
 */
export async function setPersonRoles(
  personId: string,
  displayNames: readonly string[],
): Promise<void> {
  const { error } = await supabase.rpc('set_person_roles', {
    target_person_id: personId,
    role_ids: toRoleIds(displayNames),
  });
  assertNoError(error, 'Save roles');
}
