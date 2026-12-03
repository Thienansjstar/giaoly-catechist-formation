/** Shape of the formation framework in `framework.json`. */

export interface FrameworkGroup {
  title: string;
  items: string[];
}

export interface FrameworkBeing {
  /** null for roles with no assigned retreat (Catechist Mentor). */
  retreat: string | null;
  habits: string[];
}

export interface FrameworkDimension {
  groups: FrameworkGroup[];
}

export interface FrameworkRole {
  /** Display name. Must match a `roles.name` value in the database. */
  role: string;
  tenure: string;
  /** Shown upper-cased as the stage card's call to action. */
  learn: string;
  responsibilities: string[];
  being: FrameworkBeing;
  knowing: FrameworkDimension;
  serving: FrameworkDimension;
  /** Short label for the formation path nodes. */
  short: string;
  /** 'One' … 'Five'. */
  stage: string;
}
