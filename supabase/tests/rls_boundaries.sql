-- Authorization boundary tests.
--
-- Run against the live database. Everything happens inside a transaction that
-- ROLLS BACK, so no data is changed -- but it does write and then undo, so do
-- not run it against a database where an open transaction would be a problem.
--
--   psql "$DATABASE_URL" -f supabase/tests/rls_boundaries.sql
--
-- or paste it into the Supabase SQL editor. Every row of the output should
-- read "ok". Anything starting *** is a failure.
--
-- These exist because the UI is not the security boundary and must never be
-- trusted as one. Two findings motivated them, both reproduced here before
-- they were fixed:
--
--   * Any Class Coordinator could grant themselves tech_admin, because the
--     person_roles write policy was can_edit_person() and a coordinator
--     shares a class with themselves.          (fixed: 20261123103644)
--   * Any Class Coordinator could delete anyone in their class, because the
--     people policy was a single `for all`.    (fixed: 20261203030539)

begin;

create temporary table t(n int, check_name text, outcome text);
grant all on t to authenticated;

-- Fixtures, chosen from live data so the test needs no hard-coded ids.
create temporary table fx as
select
  (select p.auth_user_id from people p
     join person_roles pr on pr.person_id = p.id
     join class_assignments ca on ca.person_id = p.id
    where pr.role_id = 'class_coordinator' and p.auth_user_id is not null
      and not exists (select 1 from person_roles x where x.person_id = p.id
                        and x.role_id in ('program_coordinator','tech_admin'))
    limit 1) as coord_auth,
  (select p.id from people p
     join person_roles pr on pr.person_id = p.id
     join class_assignments ca on ca.person_id = p.id
    where pr.role_id = 'class_coordinator' and p.auth_user_id is not null
      and not exists (select 1 from person_roles x where x.person_id = p.id
                        and x.role_id in ('program_coordinator','tech_admin'))
    limit 1) as coord_person,
  (select p.auth_user_id from people p
     join person_roles pr on pr.person_id = p.id
    where pr.role_id in ('program_coordinator','tech_admin')
      and p.auth_user_id is not null limit 1) as admin_auth;
grant all on fx to authenticated;

-- Essential. Without it the block below runs as the table owner, which
-- bypasses RLS entirely, and every "blocked" assertion reports ALLOWED.
set local role authenticated;

do $$
declare
  coord_auth   text := (select coord_auth::text from fx);
  admin_auth   text := (select admin_auth::text from fx);
  coord_person uuid := (select coord_person from fx);
  peer         uuid;
  outsider     uuid;
  n            integer;
begin
  if coord_auth is null or admin_auth is null then
    insert into t values (0, 'fixtures', '*** skipped: needs one signed-up Class Coordinator and one admin');
    return;
  end if;

  select ca.person_id into peer from class_assignments ca
   where ca.class in (select c.class from class_assignments c where c.person_id = coord_person)
     and ca.person_id <> coord_person
     and not exists (select 1 from person_roles x where x.person_id = ca.person_id
                       and x.role_id in ('class_coordinator','program_coordinator','tech_admin'))
   limit 1;

  select p.id into outsider from people p
   where not exists (select 1 from class_assignments ca where ca.person_id = p.id
                       and ca.class in (select c.class from class_assignments c
                                         where c.person_id = coord_person))
   limit 1;

  perform set_config('request.jwt.claims',
    json_build_object('role','authenticated','sub',coord_auth)::text, true);

  -- 1. escalation by direct table write
  begin
    insert into person_roles(person_id, role_id) values (coord_person, 'tech_admin');
    insert into t values (1, 'coordinator: direct INSERT of tech_admin', '*** ALLOWED');
  exception when others then
    insert into t values (1, 'coordinator: direct INSERT of tech_admin', 'ok (blocked '||sqlstate||')');
  end;

  -- 2. escalation through the RPC
  begin
    perform public.set_person_roles(coord_person, array['class_coordinator','tech_admin']);
    insert into t values (2, 'coordinator: RPC grant self tech_admin', '*** ALLOWED');
  exception when others then
    insert into t values (2, 'coordinator: RPC grant self tech_admin', 'ok (refused)');
  end;

  -- 3. the legitimate job must still work
  begin
    perform public.set_person_roles(peer, array['catechist','catechist_mentor']);
    insert into t values (3, 'coordinator: set a peer''s ministry roles', 'ok (allowed)');
  exception when others then
    insert into t values (3, 'coordinator: set a peer''s ministry roles', '*** BROKEN: '||sqlerrm);
  end;

  -- 4. an unchanged admin role is not a change, so it needs no privilege
  begin
    perform public.set_person_roles(coord_person, array['class_coordinator']);
    insert into t values (4, 'coordinator: re-save own unchanged admin role', 'ok (no diff)');
  exception when others then
    insert into t values (4, 'coordinator: re-save own unchanged admin role', '*** BROKEN: '||sqlerrm);
  end;

  -- 5-7. scope
  begin
    perform public.set_person_roles(outsider, array['catechist']);
    insert into t values (5, 'coordinator: edit someone outside their class', '*** ALLOWED');
  exception when others then
    insert into t values (5, 'coordinator: edit someone outside their class', 'ok (refused)');
  end;

  -- Raising unconditionally rolls this subtransaction back, so a regression
  -- that lets the delete through does not destroy the fixture the checks
  -- below still need. The verdict rides out in the exception message.
  begin
    delete from people where id = peer;
    get diagnostics n = row_count;
    raise exception '%', case when n > 0 then '*** DELETED '||n||' ROW(S)' else 'ok (blocked)' end;
  exception when others then
    insert into t values (6, 'coordinator: delete a peer in their class', sqlerrm);
  end;

  begin
    update people set safe_environment = not safe_environment where id = peer;
    get diagnostics n = row_count;
    insert into t values (7, 'coordinator: update safe_environment on a peer',
      case when n > 0 then 'ok (allowed)' else '*** BROKEN: 0 rows' end);
  exception when others then
    insert into t values (7, 'coordinator: update safe_environment on a peer', '*** BROKEN: '||sqlerrm);
  end;

  begin
    insert into people (legacy_num, first_name, last_name) values (999001,'Test','Person');
    insert into t values (8, 'coordinator: create a person', '*** ALLOWED');
  exception when others then
    insert into t values (8, 'coordinator: create a person', 'ok (blocked '||sqlstate||')');
  end;

  begin
    perform public.set_person_roles(peer, array['not_a_real_role']);
    insert into t values (9, 'unknown role id is rejected', '*** ACCEPTED');
  exception when others then
    insert into t values (9, 'unknown role id is rejected', 'ok (rejected)');
  end;

  -- 10-12. the unrestricted admin keeps full control
  perform set_config('request.jwt.claims',
    json_build_object('role','authenticated','sub',admin_auth)::text, true);

  begin
    perform public.set_person_roles(peer,
      (select coalesce(array_agg(role_id),'{}') from person_roles where person_id = peer)
      || 'tech_admin'::text);
    insert into t values (10, 'admin: grant tech_admin', 'ok (allowed)');
  exception when others then
    insert into t values (10, 'admin: grant tech_admin', '*** BROKEN: '||sqlerrm);
  end;

  begin
    insert into people (legacy_num, first_name, last_name) values (999002,'Test','Person');
    insert into t values (11, 'admin: create a person', 'ok (allowed)');
  exception when others then
    insert into t values (11, 'admin: create a person', '*** BROKEN: '||sqlerrm);
  end;

  begin
    delete from people where legacy_num = 999002;
    get diagnostics n = row_count;
    insert into t values (12, 'admin: delete a person',
      case when n > 0 then 'ok (allowed)' else '*** BROKEN: 0 rows' end);
  exception when others then
    insert into t values (12, 'admin: delete a person', '*** BROKEN: '||sqlerrm);
  end;
end $$;

-- Back to the owning role: the checks below read catalogs rather than
-- exercising policies, and do not want the restricted role.
reset role;

-- 13-17. grants and policies, independent of any session
insert into t
select 13, 'person_roles has no write policy',
  case when count(*) = 0 then 'ok' else '*** '||count(*)||' found' end
from pg_policies where tablename = 'person_roles' and cmd <> 'SELECT';

insert into t
select 14, 'person_roles write grants revoked from anon/authenticated',
  case when count(*) = 0 then 'ok' else '*** '||string_agg(grantee||':'||privilege_type,', ') end
from information_schema.role_table_grants
where table_name = 'person_roles' and grantee in ('anon','authenticated')
  and privilege_type in ('INSERT','UPDATE','DELETE');

insert into t
select 15, 'people DELETE requires unrestricted access',
  case when qual like '%has_unrestricted_access%' then 'ok' else '*** '||coalesce(qual,'no policy') end
from pg_policies where tablename = 'people' and cmd = 'DELETE';

insert into t
select 16, 'anon cannot execute set_person_roles',
  case when has_function_privilege('anon','public.set_person_roles(uuid,text[])','execute')
       then '*** granted' else 'ok' end;

insert into t
select 17, 'anon cannot read people.email',
  case when has_column_privilege('anon','public.people','email','select')
       then '*** readable' else 'ok' end;

select n, check_name, outcome from t order by n;

rollback;
