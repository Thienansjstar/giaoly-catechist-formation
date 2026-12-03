/**
 * Database types for Supabase project `lrrmasbimmzfgkbqvsae`.
 *
 * GENERATED from the live schema — do not hand-edit. Refresh after any
 * migration with either:
 *   - the Supabase MCP `generate_typescript_types` tool, or
 *   - `npx supabase gen types typescript --project-id lrrmasbimmzfgkbqvsae`
 *
 * Trimmed relative to the generator's raw output: the `Enums`,
 * `CompositeTypes` and `Constants` sections are omitted because this schema
 * declares none, and the `Tables<>` / `TablesInsert<>` mapped-type helpers are
 * replaced by the plain aliases at the bottom of this file. Nothing functional
 * is lost; regenerating restores the long form if it is ever needed.
 *
 * Note `people.years_experience` is TEXT, not a number — the original
 * spreadsheet import held values like "2" and "10+".
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '14.18';
  };
  public: {
    Tables: {
      audit_log: {
        Row: {
          changed_at: string;
          changed_by: string | null;
          changed_by_email: string | null;
          id: number;
          new_data: Json | null;
          old_data: Json | null;
          operation: string;
          table_name: string;
        };
        Insert: {
          changed_at?: string;
          changed_by?: string | null;
          changed_by_email?: string | null;
          id?: never;
          new_data?: Json | null;
          old_data?: Json | null;
          operation: string;
          table_name: string;
        };
        Update: {
          changed_at?: string;
          changed_by?: string | null;
          changed_by_email?: string | null;
          id?: never;
          new_data?: Json | null;
          old_data?: Json | null;
          operation?: string;
          table_name?: string;
        };
        Relationships: [];
      };
      class_assignments: {
        Row: { class: string; id: string; person_id: string };
        Insert: { class: string; id?: string; person_id: string };
        Update: { class?: string; id?: string; person_id?: string };
        Relationships: [
          {
            foreignKeyName: 'class_assignments_person_id_fkey';
            columns: ['person_id'];
            isOneToOne: false;
            referencedRelation: 'people';
            referencedColumns: ['id'];
          },
        ];
      };
      people: {
        Row: {
          auth_user_id: string | null;
          created_at: string;
          email: string | null;
          first_name: string;
          id: string;
          last_name: string;
          legacy_num: number | null;
          middle_name: string | null;
          safe_environment: boolean;
          updated_at: string;
          years_experience: string | null;
        };
        Insert: {
          auth_user_id?: string | null;
          created_at?: string;
          email?: string | null;
          first_name: string;
          id?: string;
          last_name: string;
          legacy_num?: number | null;
          middle_name?: string | null;
          safe_environment?: boolean;
          updated_at?: string;
          years_experience?: string | null;
        };
        Update: {
          auth_user_id?: string | null;
          created_at?: string;
          email?: string | null;
          first_name?: string;
          id?: string;
          last_name?: string;
          legacy_num?: number | null;
          middle_name?: string | null;
          safe_environment?: boolean;
          updated_at?: string;
          years_experience?: string | null;
        };
        Relationships: [];
      };
      person_roles: {
        Row: { person_id: string; role_id: string };
        Insert: { person_id: string; role_id: string };
        Update: { person_id?: string; role_id?: string };
        Relationships: [
          {
            foreignKeyName: 'person_roles_person_id_fkey';
            columns: ['person_id'];
            isOneToOne: false;
            referencedRelation: 'people';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'person_roles_role_id_fkey';
            columns: ['role_id'];
            isOneToOne: false;
            referencedRelation: 'roles';
            referencedColumns: ['id'];
          },
        ];
      };
      person_training: {
        Row: {
          completed_at: string | null;
          created_at: string;
          person_id: string;
          training_title: string;
        };
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          person_id: string;
          training_title: string;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          person_id?: string;
          training_title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'person_training_person_id_fkey';
            columns: ['person_id'];
            isOneToOne: false;
            referencedRelation: 'people';
            referencedColumns: ['id'];
          },
        ];
      };
      /**
       * Only `id` and `name` are read by the app. The jsonb content columns
       * (responsibilities, knowing, serving, habits) and the text columns
       * (tenure, learn, retreat, stage, short_label) hold a second, drifted
       * copy of the formation framework that nothing reads — the live copy is
       * `src/data/framework.ts`. Scheduled for removal; see CODE_REVIEW.md.
       */
      roles: {
        Row: {
          habits: NonNullable<Json>;
          id: string;
          knowing: NonNullable<Json>;
          learn: string | null;
          name: string;
          responsibilities: NonNullable<Json>;
          retreat: string | null;
          serving: NonNullable<Json>;
          short_label: string | null;
          sort_order: number;
          stage: string | null;
          tenure: string | null;
        };
        Insert: {
          habits?: NonNullable<Json>;
          id: string;
          knowing?: NonNullable<Json>;
          learn?: string | null;
          name: string;
          responsibilities?: NonNullable<Json>;
          retreat?: string | null;
          serving?: NonNullable<Json>;
          short_label?: string | null;
          sort_order?: number;
          stage?: string | null;
          tenure?: string | null;
        };
        Update: {
          habits?: NonNullable<Json>;
          id?: string;
          knowing?: NonNullable<Json>;
          learn?: string | null;
          name?: string;
          responsibilities?: NonNullable<Json>;
          retreat?: string | null;
          serving?: NonNullable<Json>;
          short_label?: string | null;
          sort_order?: number;
          stage?: string | null;
          tenure?: string | null;
        };
        Relationships: [];
      };
      training_attendance: {
        Row: {
          event_id: string;
          marked_at: string;
          person_id: string;
          training_title: string | null;
        };
        Insert: {
          event_id: string;
          marked_at?: string;
          person_id: string;
          training_title?: string | null;
        };
        Update: {
          event_id?: string;
          marked_at?: string;
          person_id?: string;
          training_title?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'training_attendance_event_id_fkey';
            columns: ['event_id'];
            isOneToOne: false;
            referencedRelation: 'training_events';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'training_attendance_person_id_fkey';
            columns: ['person_id'];
            isOneToOne: false;
            referencedRelation: 'people';
            referencedColumns: ['id'];
          },
        ];
      };
      training_events: {
        Row: {
          created_at: string;
          description: string | null;
          event_date: string | null;
          id: string;
          title: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          event_date?: string | null;
          id?: string;
          title: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          event_date?: string | null;
          id?: string;
          title?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      /** Legacy flattened view from the original import. The app does not read it. */
      roster: {
        Row: {
          catechetical_training: string | null;
          class: string | null;
          giaoly_role: string | null;
          name: string | null;
          person_id: string | null;
          safe_environment: boolean | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      can_edit_person: { Args: { target_person_id: string }; Returns: boolean };
      coordinator_classes: { Args: Record<PropertyKey, never>; Returns: string[] };
      has_unrestricted_access: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_class_coordinator: { Args: { check_email: string }; Returns: boolean };
      is_signed_in_coordinator: { Args: Record<PropertyKey, never>; Returns: boolean };
      /**
       * The only way to write person_roles — that table has no write policy.
       * Diffs the requested set against the current one and requires
       * has_unrestricted_access() for any change touching a privileged role.
       * Migration 20261123103644.
       */
      set_person_roles: {
        Args: { role_ids: string[]; target_person_id: string };
        Returns: undefined;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};

/* ---------------------------------------------------------------- aliases */

type PublicSchema = Database['public'];

export type Tables<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Update'];

export type PersonRow = Tables<'people'>;
export type RoleRow = Tables<'roles'>;
export type TrainingEventRow = Tables<'training_events'>;
