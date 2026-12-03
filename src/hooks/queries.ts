import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import * as peopleApi from '../api/people.ts';
import * as eventsApi from '../api/events.ts';
import { getCurrentCoordinator, onAuthChange } from '../api/auth.ts';
import type { Coordinator, Person, TrainingEvent } from '../domain/types.ts';

/**
 * Server state lives here rather than in module-level arrays.
 *
 * The original app kept `PEOPLE` and `EVENTS` as globals and hand-patched them
 * after every write — mirroring the attendance trigger's behaviour in
 * JavaScript, re-deriving a person's training list, splicing arrays after an
 * add or delete. That mirroring was the most error-prone code in the file, and
 * it could drift from what the database actually did.
 *
 * Invalidating a query key instead means the database stays the single source
 * of truth and the UI re-reads it. Slower by one round trip; impossible to
 * desynchronise.
 */
export const keys = {
  people: ['people'] as const,
  events: ['events'] as const,
  coordinator: ['coordinator'] as const,
};

/* ---------------------------------------------------------------- queries */

export function usePeople() {
  return useQuery<Person[]>({ queryKey: keys.people, queryFn: peopleApi.loadPeople });
}

export function useEvents() {
  return useQuery<TrainingEvent[]>({ queryKey: keys.events, queryFn: eventsApi.loadEvents });
}

/**
 * The signed-in coordinator, kept in step with Supabase's auth events.
 *
 * `staleTime: Infinity` because nothing but an auth event can change this, and
 * the subscription below pushes those straight into the cache.
 */
export function useCoordinator() {
  const qc = useQueryClient();

  useEffect(
    () =>
      onAuthChange((_event, coordinator) => {
        qc.setQueryData(keys.coordinator, coordinator);
        // Row visibility depends on who is signed in — a coordinator sees
        // columns anon cannot — so the roster is re-read on any auth change.
        void qc.invalidateQueries({ queryKey: keys.people });
      }),
    [qc],
  );

  return useQuery<Coordinator | null>({
    queryKey: keys.coordinator,
    queryFn: getCurrentCoordinator,
    staleTime: Infinity,
  });
}

/* -------------------------------------------------------------- mutations */

/** Attendance changes credit training, so both keys are refreshed. */
const invalidateRoster = (qc: QueryClient) => {
  void qc.invalidateQueries({ queryKey: keys.people });
  void qc.invalidateQueries({ queryKey: keys.events });
};

export function useSavePerson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ personId, edits }: { personId: string; edits: peopleApi.PersonEdits }) =>
      peopleApi.savePerson(personId, edits),
    onSettled: () => invalidateRoster(qc),
  });
}

export function useCreatePerson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fields: peopleApi.NewPersonFields) => peopleApi.createPerson(fields),
    onSettled: () => invalidateRoster(qc),
  });
}

export function useDeletePerson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (person: Person) => peopleApi.deletePerson(person),
    onSettled: () => invalidateRoster(qc),
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (e: { title: string; eventDate: string | null; description: string | null }) =>
      eventsApi.createEvent(e.title, e.eventDate, e.description),
    onSettled: () => invalidateRoster(qc),
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (eventId: string) => eventsApi.deleteEvent(eventId),
    onSettled: () => invalidateRoster(qc),
  });
}

export function useSetAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (a: { eventId: string; personId: string; attended: boolean }) =>
      eventsApi.setAttendance(a.eventId, a.personId, a.attended),
    onSettled: () => invalidateRoster(qc),
  });
}

export function useSetStandardsSigned() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (s: { personId: string; signed: boolean; events: readonly TrainingEvent[] }) =>
      eventsApi.setStandardsSigned(s.personId, s.signed, s.events),
    onSettled: () => invalidateRoster(qc),
  });
}
