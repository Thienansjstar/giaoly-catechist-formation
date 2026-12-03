import type { PostgrestError } from '@supabase/supabase-js';

/**
 * Thrown when a write did not take effect.
 *
 * This exists because of a Supabase/RLS behaviour that is easy to get wrong:
 * when a policy blocks an UPDATE or DELETE, Postgres does not raise an error —
 * it simply matches zero rows, and the client sees `{ error: null }`. Trusting
 * the absence of `error` therefore reports success for writes that did nothing.
 *
 * Every write path checks explicitly instead, and signals failure by throwing
 * this. Carried over from the original app, where it was the single most
 * important correctness detail.
 */
export class PersistError extends Error {
  override name = 'PersistError';
}

/** Rethrows a PostgREST error as a PersistError with context attached. */
export function assertNoError(error: PostgrestError | null, context: string): void {
  if (error) throw new PersistError(`${context}: ${error.message}`);
}

/**
 * For writes where zero affected rows means "a policy blocked this", not
 * "nothing needed changing". Pass the rows a `.select()` returned.
 */
export function assertAffectedRows(
  rows: readonly unknown[] | null,
  context: string,
): void {
  if (!rows || rows.length === 0) {
    throw new PersistError(
      `${context}: no rows changed — your account may no longer have permission.`,
    );
  }
}
