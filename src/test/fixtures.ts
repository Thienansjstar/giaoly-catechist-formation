import type { Coordinator, Person, TrainingEvent } from '../domain/types.ts';

/** One place to build test people, so a new field is added once. */
export function makePerson(over: Partial<Person> = {}): Person {
  return {
    id: 'p1',
    legacyNum: 1,
    firstName: 'An',
    middleName: null,
    lastName: 'Tran',
    fullName: 'An Tran',
    roles: ['Catechist'],
    classes: [],
    training: [],
    safeEnvironment: false,
    yearsExperience: null,
    updatedAt: '2026-01-01T00:00:00Z',
    ...over,
  };
}

export function makeCoordinator(over: Partial<Coordinator> = {}): Coordinator {
  return {
    authUserId: 'a1',
    email: 'coord@example.test',
    personId: 'p9',
    classes: ['Lop 7'],
    roles: ['Class Coordinator'],
    unrestricted: false,
    ...over,
  };
}

export function makeEvent(over: Partial<TrainingEvent> = {}): TrainingEvent {
  return {
    id: 'e1',
    title: 'Co-Teaching',
    eventDate: '2026-09-12',
    description: null,
    attendeeIds: [],
    ...over,
  };
}
