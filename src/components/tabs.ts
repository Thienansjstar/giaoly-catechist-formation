export const TAB_DEFS = [
  { key: 'responsibilities', main: 'Responsibilities', sub: '' },
  { key: 'being', main: 'Spiritual Formation', sub: '“Being” (Who am I becoming?)' },
  { key: 'knowing', main: 'Knowledge of the Faith', sub: '“Knowing” (What do I believe?)' },
  {
    key: 'serving',
    main: 'Catechetical Skills',
    sub: '“Serving” (How do I accompany, teach, & lead?)',
  },
  { key: 'roster', main: 'Roster', sub: '' },
  { key: 'events', main: 'Events', sub: '' },
] as const;

export type TabKey = (typeof TAB_DEFS)[number]['key'];
