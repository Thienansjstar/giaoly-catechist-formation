import { supabase } from '../lib/supabase.ts';
import { assertAffectedRows, assertNoError, PersistError } from '../lib/errors.ts';
import { naturalCompare } from '../lib/sort.ts';
import { setPersonRoles } from './roles.ts';
import type { Person } from '../domain/types.ts';

/** The exact column list the roster page is allowed to read while signed out. */
const PERSON_SELECT =
  'id, legacy_num, first_name, middle_name, last_name, safe_environment, years_experience, ' +
  'person_roles(roles(name)), person_training(training_title), class_assignments(class)';

type PersonQueryRow = {
  id: string;
  legacy_num: number | null;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  safe_environment: boolean;
  years_experience: string | null;
  person_roles: Array<{ roles: { name: string } | null }> | null;
  person_training: Array<{ training_title: string }> | null;
  class_assignments: Array<{ class: string }> | null;
};

function toPerson(row: PersonQueryRow): Person {
  const classes = (row.class_assignments ?? []).map((c) => c.class).sort(naturalCompare);
  return {
    id: row.id,
    legacyNum: row.legacy_num,
    firstName: row.first_name,
    middleName: row.middle_name,
    lastName: row.last_name,
    fullName: [row.first_name, row.middle_name, row.last_name].filter(Boolean).join(' '),
    roles: (row.person_roles ?? [])
      .map((pr) => pr.roles?.name)
      .filter((n): n is string => Boolean(n)),
    classes,
    training: (row.person_training ?? []).map((t) => t.training_title),
    safeEnvironment: row.safe_environment,
    yearsExperience: row.years_experience,
  };
}

export async function loadPeople(): Promise<Person[]> {
  const { data, error } = await supabase
    .from('people')
    .select(PERSON_SELECT)
    .order('legacy_num');
  if (error) throw new Error(`Could not load the roster: ${error.message}`);
  return (data as unknown as PersonQueryRow[]).map(toPerson);
}

/* ------------------------------------------------------------------ writes */

export async function updateSafeEnvironment(personId: string, value: boolean): Promise<void> {
  const { data, error } = await supabase
    .from('people')
    .update({ safe_environment: value })
    .eq('id', personId)
    .select('id');
  assertNoError(error, 'Save safe environment');
  // RLS blocks by matching zero rows rather than erroring, so an empty result
  // is the only signal that the policy refused this.
  assertAffectedRows(data, 'Save safe environment');
}

/**
 * Diffs rather than deleting every row and rebuilding.
 *
 * Both this and `setTraining` used to delete all of a person's rows and
 * re-insert them. For training that silently dropped `completed_at` and
 * destroyed real records; for classes no column was lost, but the pattern
 * still had a window where the person belonged to nothing, and it churned the
 * audit log on every save even when nothing changed.
 */
export async function setClasses(personId: string, classes: readonly string[]): Promise<void> {
  const wanted = [...new Set(classes)];

  const { data: existing, error: readErr } = await supabase
    .from('class_assignments')
    .select('class')
    .eq('person_id', personId);
  assertNoError(readErr, 'Read classes');
  const have = (existing ?? []).map((r) => r.class);

  const toRemove = have.filter((c) => !wanted.includes(c));
  const toAdd = wanted.filter((c) => !have.includes(c));

  if (toRemove.length) {
    const { error } = await supabase
      .from('class_assignments')
      .delete()
      .eq('person_id', personId)
      .in('class', toRemove);
    assertNoError(error, 'Remove classes');
  }
  if (toAdd.length) {
    const { error } = await supabase
      .from('class_assignments')
      .insert(toAdd.map((cls) => ({ person_id: personId, class: cls })));
    assertNoError(error, 'Save classes');
  }
}

/**
 * Diffs, so a credit that is staying keeps its `completed_at` — the date the
 * attendance trigger wrote from the event. Rebuilding every row from
 * (person_id, training_title) alone is what erased those dates.
 *
 * A newly added title gets a null `completed_at`, which is correct: it is a
 * hand-entered credit with no event behind it.
 */
export async function setTraining(personId: string, titles: readonly string[]): Promise<void> {
  const wanted = [...new Set(titles)];

  const { data: existing, error: readErr } = await supabase
    .from('person_training')
    .select('training_title')
    .eq('person_id', personId);
  assertNoError(readErr, 'Read training');
  const have = (existing ?? []).map((r) => r.training_title);

  const toRemove = have.filter((t) => !wanted.includes(t));
  const toAdd = wanted.filter((t) => !have.includes(t));

  if (toRemove.length) {
    const { error } = await supabase
      .from('person_training')
      .delete()
      .eq('person_id', personId)
      .in('training_title', toRemove);
    assertNoError(error, 'Remove training');
  }
  if (toAdd.length) {
    const { error } = await supabase
      .from('person_training')
      .insert(toAdd.map((training_title) => ({ person_id: personId, training_title })));
    assertNoError(error, 'Save training');
  }
}

export interface PersonEdits {
  classes: readonly string[];
  safeEnvironment: boolean;
  roles: readonly string[];
  /** Omitted when the editor may not change training. */
  training?: readonly string[] | undefined;
}

/**
 * Applies every field of a person edit.
 *
 * Classes go first: if this save is what brings someone into the coordinator's
 * class for the first time, `can_edit_person()` needs that row to exist before
 * the other writes — which RLS gates on already sharing a class — are tried.
 *
 * These are still separate round trips, so a failure part-way leaves earlier
 * writes applied. Collapsing them into one transactional RPC, the way
 * `set_person_roles` already is, is the remaining piece of that finding.
 */
export async function savePerson(personId: string, edits: PersonEdits): Promise<void> {
  await setClasses(personId, edits.classes);
  await updateSafeEnvironment(personId, edits.safeEnvironment);
  await setPersonRoles(personId, edits.roles);
  if (edits.training) await setTraining(personId, edits.training);
}

/* ------------------------------------------------------- create and delete */

export interface NewPersonFields {
  firstName: string;
  middleName: string | null;
  lastName: string;
  safeEnvironment: boolean;
  yearsExperience: string | null;
  classes: readonly string[];
  roles: readonly string[];
  training: readonly string[];
}

/**
 * Next free spreadsheet row number.
 *
 * Read from the database rather than from whatever the browser has in memory,
 * which is what the original did. Still racy — two admins adding at the same
 * moment can pick the same number and one will hit the unique constraint. The
 * real fix is an identity column or a sequence; until then the constraint
 * turns the race into a clean error rather than a duplicate.
 */
async function nextLegacyNum(): Promise<number> {
  const { data, error } = await supabase
    .from('people')
    .select('legacy_num')
    .order('legacy_num', { ascending: false })
    .limit(1)
    .maybeSingle();
  assertNoError(error, 'Find the next roster number');
  return (data?.legacy_num ?? 0) + 1;
}

export async function createPerson(fields: NewPersonFields): Promise<string> {
  const legacyNum = await nextLegacyNum();
  const { data, error } = await supabase
    .from('people')
    .insert({
      legacy_num: legacyNum,
      first_name: fields.firstName,
      middle_name: fields.middleName,
      last_name: fields.lastName,
      safe_environment: fields.safeEnvironment,
      years_experience: fields.yearsExperience,
    })
    .select('id')
    .single();
  if (error || !data) {
    throw new PersistError(`Add catechist: ${error ? error.message : 'no row returned'}`);
  }

  const personId = data.id;
  try {
    if (fields.classes.length) await setClasses(personId, fields.classes);
    if (fields.roles.length) await setPersonRoles(personId, fields.roles);
    if (fields.training.length) await setTraining(personId, fields.training);
  } catch (err) {
    // Don't leave a half-built person on the roster: undo the row we just
    // created so the admin can fix the input and retry the whole thing.
    await supabase.from('people').delete().eq('id', personId);
    throw err;
  }
  return personId;
}

export async function deletePerson(person: Person): Promise<void> {
  const { data, error } = await supabase
    .from('people')
    .delete()
    .eq('id', person.id)
    .select('id');
  assertNoError(error, `Delete ${person.fullName}`);
  assertAffectedRows(data, `Delete ${person.fullName}`);
  // Classes, roles, training and attendance cascade in the database.
}
