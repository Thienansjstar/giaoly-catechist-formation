-- Critical: any Class Coordinator could make themselves Tech Admin.
--
-- can_edit_person(X) is true when X shares a class with the signed-in
-- coordinator -- and a coordinator shares a class with themselves. The
-- person_roles write policy from 20260817110512 was can_edit_person(person_id),
-- so a Class Coordinator could insert (self, 'tech_admin'), which makes
-- has_unrestricted_access() true and hands them edit rights over every person
-- on the roster. ALL_ROLE_OPTIONS in index.html offered both privileged roles
-- in the person modal's checkboxes, so this took three clicks in the UI -- no
-- API knowledge required. Reproduced against this database before the fix.
--
-- Fix: person_roles gets no write policy at all. Role changes go through
-- set_person_roles(), which
--   * still requires can_edit_person() on the target, and
--   * DIFFS the requested set against the current one, requiring
--     has_unrestricted_access() for any change that adds or removes a
--     privileged role.
--
-- Diffing is what keeps an ordinary Class Coordinator save working. The old
-- client did delete-all-then-insert-all, so saving someone who merely HOLDS an
-- admin role would have looked like removing and re-granting it. Against a
-- diff, an unchanged role is not a change and needs no privilege.

-- ----------------------------------------------------------------- the gate

create or replace function public.set_person_roles(
  target_person_id uuid,
  role_ids text[]
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  -- Every role that confers edit rights over someone else. class_coordinator
  -- is included deliberately: granting it is lateral rather than vertical
  -- escalation, but it still lets one coordinator widen the admin circle with
  -- no Program Coordinator involved. This array is the only place to loosen
  -- that if it proves too strict in practice.
  privileged constant text[] := array['class_coordinator','program_coordinator','tech_admin'];
  wanted      text[];
  current_ids text[];
  added       text[];
  removed     text[];
  offending   text;
begin
  select coalesce(array_agg(distinct r), '{}'::text[]) into wanted
    from unnest(coalesce(role_ids, '{}'::text[])) as r;

  -- Fail with something the UI can show, not an FK constraint name.
  select string_agg(w, ', ') into offending
    from unnest(wanted) w
   where not exists (select 1 from roles where roles.id = w);
  if offending is not null then
    raise exception 'Unknown role: %', offending using errcode = '22023';
  end if;

  if not public.can_edit_person(target_person_id) then
    raise exception 'You do not have permission to edit this person''s roles'
      using errcode = '42501';
  end if;

  select coalesce(array_agg(role_id), '{}'::text[]) into current_ids
    from person_roles where person_id = target_person_id;

  select coalesce(array_agg(w), '{}'::text[]) into added
    from unnest(wanted) w where not (w = any(current_ids));
  select coalesce(array_agg(c), '{}'::text[]) into removed
    from unnest(current_ids) c where not (c = any(wanted));

  if (added && privileged or removed && privileged)
     and not public.has_unrestricted_access() then
    select string_agg(distinct x, ', ') into offending
      from unnest(added || removed) x
     where x = any(privileged);
    raise exception
      'Only a Program Coordinator or Tech Admin can grant or remove these roles: %',
      offending using errcode = '42501';
  end if;

  if array_length(removed, 1) > 0 then
    delete from person_roles
     where person_id = target_person_id and role_id = any(removed);
  end if;

  if array_length(added, 1) > 0 then
    insert into person_roles (person_id, role_id)
    select target_person_id, a from unnest(added) a;
  end if;
end;
$$;

-- Per 20260903063235: drop the implicit PUBLIC grant, then name the one role
-- that may call this.
revoke all on function public.set_person_roles(uuid, text[]) from public, anon;
grant execute on function public.set_person_roles(uuid, text[]) to authenticated;

-- -------------------------------------------------- close the direct route

-- With RLS on and no permissive write policy, authenticated cannot write
-- person_roles by any path except the function above. The table-level grants
-- go too, so a future policy mistake is not immediately exploitable -- the
-- same defence-in-depth argument as 20260903063138. SECURITY DEFINER runs as
-- the owner, so set_person_roles() is unaffected, and ON DELETE CASCADE from
-- people is enforced by the system rather than the caller's grants.
drop policy if exists "person_roles writable by own-class coordinators" on person_roles;
revoke insert, update, delete on public.person_roles from authenticated;
