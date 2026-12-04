-- Collapses a person edit into one transactional call, and stops an admin
-- deleting their own record.

-- 1. Who am I, as a roster row ---------------------------------------------
-- A policy on `people` cannot subquery `people` without recursing through
-- itself, so this is a SECURITY DEFINER helper, like the others.
create or replace function public.current_person_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$ select id from people where auth_user_id = auth.uid() $$;

revoke all on function public.current_person_id() from public, anon;
grant execute on function public.current_person_id() to authenticated;

-- 2. You cannot delete yourself --------------------------------------------
-- Deleting your own row sets auth_user_id adrift: is_signed_in_coordinator()
-- goes false and you lose all access with no way back through the UI. The
-- directory warned about this in text but nothing stopped it, and the audit
-- log shows a near-miss in September where an admin wiped their own roles in
-- an ordinary save and needed someone else to restore them.
drop policy if exists "people deletable by unrestricted users" on people;
create policy "people deletable by unrestricted users" on people
  for delete to authenticated
  using (
    public.has_unrestricted_access()
    and id is distinct from public.current_person_id()
  );

-- 3. One atomic save -------------------------------------------------------
--
-- The client did four sequential round trips: classes, safe environment,
-- roles, training. A failure part-way left the earlier ones applied while
-- telling the user nothing was saved -- which actually happened in
-- production when the roles write started failing.
--
-- It also had no concurrency control at all. Two coordinators editing the
-- same catechist: last save wins silently, and the first never learns their
-- change was overwritten. `expected_updated_at` closes that; pass the value
-- the record was loaded with and a stale edit is refused instead of
-- clobbering.
--
-- SECURITY DEFINER, so RLS does not apply inside and the checks below ARE
-- the boundary. They mirror the policies exactly:
--   can_edit_person            -- may I touch this person at all
--   set_person_roles           -- its own privileged-role rules, unchanged
--   has_unrestricted_access    -- training is admin-only
create or replace function public.save_person(
  target_person_id    uuid,
  expected_updated_at timestamptz,
  p_classes           text[],
  p_safe_environment  boolean,
  p_role_ids          text[],
  p_training          text[] default null   -- null = leave training alone
)
returns timestamptz
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  cur_updated timestamptz;
  classes     text[] := array(select distinct unnest(coalesce(p_classes, '{}'::text[])));
  training    text[] := case when p_training is null then null
                        else array(select distinct unnest(p_training)) end;
begin
  -- Lock the row so a concurrent save cannot interleave with this one.
  select updated_at into cur_updated from people where id = target_person_id for update;
  if not found then
    raise exception 'That person is no longer on the roster.' using errcode = '02000';
  end if;

  if not public.can_edit_person(target_person_id) then
    raise exception 'You do not have permission to edit this person.' using errcode = '42501';
  end if;

  if expected_updated_at is not null and cur_updated is distinct from expected_updated_at then
    raise exception
      'Someone else changed this record while you were editing it. Reload and try again.'
      using errcode = '40001';
  end if;

  -- Classes: diff, so untouched rows keep their identity.
  delete from class_assignments ca
   where ca.person_id = target_person_id and not (ca.class = any (classes));
  insert into class_assignments (person_id, class)
  select target_person_id, c from unnest(classes) c
   where not exists (select 1 from class_assignments x
                      where x.person_id = target_person_id and x.class = c);

  perform public.set_person_roles(target_person_id, coalesce(p_role_ids, '{}'::text[]));

  if training is not null then
    if not public.has_unrestricted_access() then
      raise exception 'Only a Program Coordinator or Tech Admin can edit training.'
        using errcode = '42501';
    end if;
    -- Diff, so a credit that is staying keeps its completed_at -- the date
    -- the attendance trigger wrote from the event.
    delete from person_training pt
     where pt.person_id = target_person_id and not (pt.training_title = any (training));
    insert into person_training (person_id, training_title)
    select target_person_id, t from unnest(training) t
     where not exists (select 1 from person_training x
                        where x.person_id = target_person_id and x.training_title = t);
  end if;

  -- Always write, even when the value is unchanged, so updated_at advances
  -- and the next save's concurrency check has a fresh version to compare.
  update people
     set safe_environment = coalesce(p_safe_environment, safe_environment)
   where id = target_person_id
  returning updated_at into cur_updated;

  return cur_updated;
end;
$$;

revoke all on function
  public.save_person(uuid, timestamptz, text[], boolean, text[], text[]) from public, anon;
grant execute on function
  public.save_person(uuid, timestamptz, text[], boolean, text[], text[]) to authenticated;
