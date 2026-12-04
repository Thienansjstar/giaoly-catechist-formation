-- Three unrelated bits of housekeeping, all from CODE_REVIEW.md.

-- 1. The second, drifted copy of the formation framework ------------------
--
-- `roles` was given columns to hold the framework content that used to live
-- in a JS constant. The app never read them -- it kept the JS copy -- and the
-- two drifted badly: Assistant Catechist had 7 responsibilities in the app
-- and 6 here, with different wording, and the DB copy had text the app never
-- showed. Verified before dropping: the only consumers of this table are
-- `roles.name` and `roles.sort_order` (the roster view and person_roles
-- joins). Nothing reads the content columns.
--
-- The live copy is src/data/framework.json. Deleting these closes the
-- duplication by elimination rather than by trying to sync two sources.
alter table roles
  drop column responsibilities,
  drop column knowing,
  drop column serving,
  drop column habits,
  drop column learn,
  drop column retreat,
  drop column short_label,
  drop column stage,
  drop column tenure;

-- `roles writable by unrestricted users` existed so Program Coordinators
-- could maintain that content. With the content gone the only writable
-- columns are id, name and sort_order -- renaming a role or reordering the
-- path -- which is a schema change, not data entry. Nothing in the app
-- writes this table.
drop policy if exists "roles writable by unrestricted users" on roles;

-- 2. Foreign keys without a covering index (linter 0001) ------------------
--
-- Deleting a referenced row makes Postgres check every referencing table.
-- Without these, deleting a role scans all of person_roles and deleting a
-- person scans all of training_attendance. Negligible at this size; wrong
-- by construction.
create index if not exists person_roles_role_id_idx
  on person_roles (role_id);
create index if not exists training_attendance_person_id_idx
  on training_attendance (person_id);

-- Never used since the table was created (linter 0005). people_email_idx in
-- particular indexes a column anon cannot even read, and lookups by email go
-- through auth_user_id instead.
drop index if exists people_last_name_idx;
drop index if exists people_email_idx;

-- 3. legacy_num assigns itself --------------------------------------------
--
-- The client computed "max + 1", first from its in-memory array and later
-- from a query. Both race: two admins adding at the same moment pick the same
-- number, and one hits the unique constraint. A sequence removes the race
-- and the round trip.
--
-- setval with is_called => true means the next value is max + 1.
create sequence if not exists people_legacy_num_seq as integer;
select setval('people_legacy_num_seq', coalesce((select max(legacy_num) from people), 0), true);
alter table people alter column legacy_num set default nextval('people_legacy_num_seq');
alter sequence people_legacy_num_seq owned by people.legacy_num;
