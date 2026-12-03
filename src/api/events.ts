import { supabase } from '../lib/supabase.ts';
import { assertNoError, PersistError } from '../lib/errors.ts';
import { STANDARDS_TITLE } from '../domain/standards.ts';
import type { TrainingEvent } from '../domain/types.ts';

export async function loadEvents(): Promise<TrainingEvent[]> {
  const { data, error } = await supabase
    .from('training_events')
    .select('id, title, event_date, description, training_attendance(person_id)')
    .order('event_date', { ascending: false, nullsFirst: false });
  if (error) throw new Error(`Could not load training events: ${error.message}`);
  return (data ?? []).map((e) => ({
    id: e.id,
    title: e.title,
    eventDate: e.event_date,
    description: e.description,
    attendeeIds: (e.training_attendance ?? []).map((a) => a.person_id),
  }));
}

export async function createEvent(
  title: string,
  eventDate: string | null,
  description: string | null,
): Promise<string> {
  const { data, error } = await supabase
    .from('training_events')
    .insert({ title, event_date: eventDate || null, description: description || null })
    .select('id')
    .single();
  if (error || !data) {
    throw new PersistError(`Create event: ${error ? error.message : 'no row returned'}`);
  }
  return data.id;
}

export async function deleteEvent(eventId: string): Promise<void> {
  const { error } = await supabase.from('training_events').delete().eq('id', eventId);
  assertNoError(error, 'Delete event');
}

/**
 * Marking attendance is what credits the training: a database trigger writes
 * the matching `person_training` row, with `completed_at` taken from the
 * event's date. The client deliberately does not dual-write that — the
 * trigger is the source of truth, so the two can never disagree.
 */
export async function setAttendance(
  eventId: string,
  personId: string,
  attended: boolean,
): Promise<void> {
  if (attended) {
    const { error } = await supabase
      .from('training_attendance')
      .insert({ event_id: eventId, person_id: personId });
    assertNoError(error, 'Mark attendance');
  } else {
    const { error } = await supabase
      .from('training_attendance')
      .delete()
      .eq('event_id', eventId)
      .eq('person_id', personId);
    assertNoError(error, 'Remove attendance');
  }
}

/**
 * Toggling the Standards of Conduct column goes through the event's
 * attendance when that event exists, so the trigger writes the credit and the
 * Events panel and the roster column can never disagree. Only if the event has
 * been deleted does it fall back to writing the bare credit row.
 */
export async function setStandardsSigned(
  personId: string,
  signed: boolean,
  events: readonly TrainingEvent[],
): Promise<void> {
  const event = events.find((e) => e.title === STANDARDS_TITLE);
  if (event) {
    await setAttendance(event.id, personId, signed);
    return;
  }
  if (signed) {
    const { error } = await supabase
      .from('person_training')
      .upsert(
        { person_id: personId, training_title: STANDARDS_TITLE },
        { onConflict: 'person_id,training_title' },
      );
    assertNoError(error, 'Mark Standards of Conduct');
  } else {
    const { error } = await supabase
      .from('person_training')
      .delete()
      .eq('person_id', personId)
      .eq('training_title', STANDARDS_TITLE);
    assertNoError(error, 'Clear Standards of Conduct');
  }
}
