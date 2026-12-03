-- Critical: a Class Coordinator could delete anyone in their own class.
--
-- 20260817110512 gave people a single `for all` policy using can_edit_person(id).
-- `for all` covers DELETE, so the per-class edit check was also the delete
-- check -- while the comment above deletePerson() in index.html claimed "the
-- database gates it too (can_edit_person -> has_unrestricted_access)". It did
-- not: the people policy never called has_unrestricted_access(). The UI hid
-- the button from everyone but a Tech Admin, so this was reachable only
-- through the REST API, but the delete cascades to class_assignments,
-- person_roles, person_training and training_attendance -- a Class Coordinator
-- could erase a catechist's entire history. Checked the audit log before
-- fixing: only two interactive deletes have ever happened and both were by
-- unrestricted accounts, so this was never used.
--
-- Fix: replace the one `for all` policy with one policy per action, so each
-- can carry the check that action actually warrants.
--
--   UPDATE  can_edit_person(id)        unchanged -- persistSafeEnvironment()
--                                      is a Class Coordinator's job
--   INSERT  has_unrestricted_access()  was already true in practice, by
--                                      accident: can_edit_person() is false
--                                      for a brand-new id because no
--                                      class_assignments row exists yet. Now
--                                      it says so on purpose.
--   DELETE  has_unrestricted_access()  the fix
--
-- Dropping `for all` also retires the redundant permissive SELECT policy it
-- created for `authenticated` (performance linter 0006) -- reads are already
-- covered by "people readable by everyone".

drop policy if exists "people writable by own-class coordinators" on people;

create policy "people updatable by own-class coordinators" on people
  for update to authenticated
  using (public.can_edit_person(id))
  with check (public.can_edit_person(id));

create policy "people insertable by unrestricted users" on people
  for insert to authenticated
  with check (public.has_unrestricted_access());

create policy "people deletable by unrestricted users" on people
  for delete to authenticated
  using (public.has_unrestricted_access());
