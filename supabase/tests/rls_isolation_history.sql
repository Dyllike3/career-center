-- RLS isolation check for the experiences and projects tables (0001_profile),
-- used by T7 (#6). Run it in the Supabase SQL editor as the postgres role, AFTER
-- applying 0001, on a test project only. It uses two fictional users, raises an
-- exception on the first failure, and rolls everything back.
-- Status: written 2026-12-13, NOT yet run (no project; #5).

begin;

insert into auth.users (id, email)
values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'alice.rls@example.com'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'bob.rls@example.com');

-- Act as Alice: one experience and one project. user_id defaults to auth.uid().
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);

insert into public.experiences (id, title, organization, start_date, end_date)
values ('dddddddd-0000-4000-8000-000000000004', 'Software Engineering Intern', 'Example Corp', '2025-06-01', '2025-08-31');
insert into public.projects (id, name, url, skill_names)
values ('eeeeeeee-0000-4000-8000-000000000005', 'Career Center', 'https://example.com/cc', '{TypeScript}');

do $$ begin
  if (select count(*) from public.experiences) <> 1 then raise exception 'FAIL: Alice should see her 1 experience'; end if;
  if (select count(*) from public.projects) <> 1 then raise exception 'FAIL: Alice should see her 1 project'; end if;
  if (select user_id from public.projects) <> 'aaaaaaaa-0000-4000-8000-000000000001' then
    raise exception 'FAIL: project user_id did not default to auth.uid()';
  end if;
end $$;

-- The tables refuse what the validators refuse.
do $$ begin
  begin
    insert into public.experiences (title, organization, start_date, end_date)
    values ('Role', 'Example Corp', '2025-08-31', '2025-06-01');
    raise exception 'FAIL: end date before start date was accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.projects (name, url) values ('P', 'javascript:alert(1)');
    raise exception 'FAIL: a non-http(s) project URL was accepted';
  exception when check_violation then null;
  end;
end $$;

-- Act as Bob.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}', true);

do $$ begin
  if (select count(*) from public.experiences) <> 0 then raise exception 'FAIL: Bob can read Alice''s experiences'; end if;
  if (select count(*) from public.projects) <> 0 then raise exception 'FAIL: Bob can read Alice''s projects'; end if;
end $$;

-- Bob tries to change or delete Alice's rows. RLS makes these affect 0 rows.
update public.experiences set title = 'Hacked' where id = 'dddddddd-0000-4000-8000-000000000004';
update public.projects set name = 'Hacked' where id = 'eeeeeeee-0000-4000-8000-000000000005';
delete from public.experiences where id = 'dddddddd-0000-4000-8000-000000000004';
delete from public.projects where id = 'eeeeeeee-0000-4000-8000-000000000005';

-- Bob tries to insert rows owned by Alice. Both must fail (with check).
do $$ begin
  begin
    insert into public.experiences (user_id, title, organization)
    values ('aaaaaaaa-0000-4000-8000-000000000001', 'Planted', 'Example Corp');
    raise exception 'FAIL: Bob inserted an experience for Alice';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.projects (user_id, name) values ('aaaaaaaa-0000-4000-8000-000000000001', 'Planted');
    raise exception 'FAIL: Bob inserted a project for Alice';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Back to Alice: her rows are intact.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$ begin
  if (select title from public.experiences where id = 'dddddddd-0000-4000-8000-000000000004') is distinct from 'Software Engineering Intern' then
    raise exception 'FAIL: Alice''s experience was changed by Bob';
  end if;
  if (select name from public.projects where id = 'eeeeeeee-0000-4000-8000-000000000005') is distinct from 'Career Center' then
    raise exception 'FAIL: Alice''s project was changed by Bob';
  end if;
end $$;

-- The anonymous role sees nothing.
reset role;
set local role anon;
do $$ begin
  begin
    perform count(*) from public.experiences;
    raise exception 'FAIL: anon can query experiences';
  exception when insufficient_privilege then null;
  end;
  begin
    perform count(*) from public.projects;
    raise exception 'FAIL: anon can query projects';
  exception when insufficient_privilege then null;
  end;
end $$;

select 'Experiences/projects RLS isolation checks passed' as result;
rollback;
