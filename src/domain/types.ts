/** A catechist on the roster, as the UI consumes them. */
export interface Person {
  /** Primary key. Use this for every write. */
  id: string;
  /**
   * The row number from the original spreadsheet import. Still used as a
   * human-facing identifier, but NOT as a key for writes — the old code mixed
   * the two and that was a recurring source of bugs.
   */
  legacyNum: number | null;
  firstName: string;
  middleName: string | null;
  lastName: string;
  /** first + middle + last, blanks dropped. */
  fullName: string;
  /** Display names, e.g. 'Class Coordinator' — not slugs. */
  roles: string[];
  /** Naturally sorted: 'Lop 2' before 'Lop 10'. */
  classes: string[];
  /** Every credit, INCLUDING the Standards of Conduct one. */
  training: string[];
  /**
   * A boolean, unlike the original app's 'Yes' | 'No' strings. The column has
   * always been boolean; the strings were a UI concern leaking into the model.
   */
  safeEnvironment: boolean;
  /** Free text — the import holds values like '2' and '>4'. */
  yearsExperience: string | null;
  /**
   * Optimistic-concurrency token. Send it back with a save; if the record
   * moved on in the meantime the database refuses rather than clobbering
   * someone else's edit.
   */
  updatedAt: string;
}

/** A training session people can be marked as having attended. */
export interface TrainingEvent {
  id: string;
  title: string;
  /** ISO date, or null for "Date TBD". */
  eventDate: string | null;
  description: string | null;
  attendeeIds: string[];
}

/** The signed-in user, once resolved against the roster. */
export interface Coordinator {
  authUserId: string;
  email: string;
  /** null if the auth account is not linked to a roster row. */
  personId: string | null;
  classes: string[];
  roles: string[];
  /** Program Coordinator or Tech Admin: may edit anyone. */
  unrestricted: boolean;
}
