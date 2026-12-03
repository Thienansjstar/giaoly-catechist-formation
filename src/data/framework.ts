/**
 * The formation framework: the single source of truth for the static content
 * on the Responsibilities / Spiritual Formation / Knowledge / Skills tabs.
 *
 * Content lives in `framework.json` so it can be edited without touching
 * TypeScript. The `roles` table in the database has columns for this same
 * content, but nothing reads them and the two copies have drifted — the JSON
 * here is authoritative. See CODE_REVIEW.md.
 *
 * `role` must match a `roles.name` value in the database, because the roster
 * tab filters people by it.
 */
import raw from './framework.json';
import type { FrameworkRole } from './framework.types.ts';

export const FRAMEWORK: readonly FrameworkRole[] = raw;

export const ROLE_ORDER: readonly string[] = FRAMEWORK.map((f) => f.role);

export function frameworkFor(role: string): FrameworkRole | undefined {
  return FRAMEWORK.find((f) => f.role === role);
}
