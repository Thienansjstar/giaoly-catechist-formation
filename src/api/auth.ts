import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase.ts';
import { isUnrestricted } from '../domain/roles.ts';
import type { Coordinator } from '../domain/types.ts';

/**
 * Resolves a signed-in auth user against their roster row, so the UI knows
 * which people they may edit.
 *
 * This is a convenience, not a security boundary: the same rules are enforced
 * server-side by RLS and `can_edit_person`. Fetching them here only lets the
 * UI tell someone they cannot edit a record *before* they try and hit a
 * permission error.
 */
async function loadCoordinatorProfile(
  authUserId: string,
): Promise<Pick<Coordinator, 'personId' | 'classes' | 'roles' | 'unrestricted'>> {
  const { data, error } = await supabase
    .from('people')
    .select('id, class_assignments(class), person_roles(roles(name))')
    .eq('auth_user_id', authUserId)
    .maybeSingle();

  if (error || !data) {
    return { personId: null, classes: [], roles: [], unrestricted: false };
  }
  const roles = (data.person_roles ?? [])
    .map((pr) => pr.roles?.name)
    .filter((n): n is string => Boolean(n));
  return {
    personId: data.id,
    classes: (data.class_assignments ?? []).map((c) => c.class),
    roles,
    unrestricted: isUnrestricted(roles),
  };
}

export async function coordinatorFromSession(
  session: Session | null,
): Promise<Coordinator | null> {
  if (!session) return null;
  const profile = await loadCoordinatorProfile(session.user.id);
  return {
    authUserId: session.user.id,
    email: session.user.email ?? '',
    ...profile,
  };
}

export async function getCurrentCoordinator(): Promise<Coordinator | null> {
  const { data } = await supabase.auth.getSession();
  return coordinatorFromSession(data.session ?? null);
}

/**
 * Subscribes to sign-in / sign-out / token-refresh / password-recovery.
 * Returns an unsubscribe function for React to call on unmount.
 */
export function onAuthChange(
  handler: (event: string, coordinator: Coordinator | null) => void,
): () => void {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    void coordinatorFromSession(session).then((c) => handler(event, c));
  });
  return () => data.subscription.unsubscribe();
}

/* --------------------------------------------------------------- mutations */

export async function signIn(email: string, password: string): Promise<Coordinator | null> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Log in failed: ${error.message}`);
  return coordinatorFromSession(data.session);
}

/**
 * Sign-up only succeeds for an email already on the roster as a Coordinator or
 * Admin — a trigger on auth.users enforces it.
 *
 * The message deliberately does not distinguish "not on the roster" from
 * "already registered". Either specific answer would turn this form into an
 * oracle for which parish emails hold admin roles.
 */
export async function signUp(email: string, password: string): Promise<Coordinator | null> {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) {
    throw new Error(
      'Sign-up failed: this email is not recognised as a Coordinator or Admin, ' +
        'or an account already exists.',
    );
  }
  return coordinatorFromSession(data.session);
}

export async function requestPasswordReset(email: string): Promise<void> {
  // Drop any existing fragment: Supabase appends the recovery token as one.
  // split() always yields at least one element, but noUncheckedIndexedAccess
  // cannot know that, so the fallback makes it explicit rather than asserted.
  const redirectTo = window.location.href.split('#')[0] ?? window.location.href;
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw new Error(`Could not send reset link: ${error.message}`);
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(`Could not update password: ${error.message}`);
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}
