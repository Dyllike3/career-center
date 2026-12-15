-- RLS isolation check for 0001_profile. Run in the Supabase SQL editor (as
-- the postgres role) AFTER applying the migration, on a test project only.
-- It creates two fictional users, acts as each via request.jwt.claims, and
-- raises an exception on the first isolation failure. Everything is rolled
-- back at the end. Status: written 2026-12-12, NOT yet run (no project).

begin;

insert into auth.users (id, email)
values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'alice.rls@example.com'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'bob.rls@example.com');

-- Act as Alice
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);

select public.replace_profile(
  '{"skills":[{"id":"cccccccc-0000-4000-8000-000000000003","name":"Rust","status":"demonstrated",
    "evidence":[{"id":"dddddddd-0000-4000-8000-000000000004","text":"CLI tool"}]}]}'::jsonb
);

do $$ begin
  if (select count(*) from public.skills) <> 1 then raise exception 'FAIL: Alice should see her 1 skill'; end if;
end $$;

-- Act as Bob
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}', true);

do $$ begin
  if (select count(*) from public.skills) <> 0 then raise exception 'FAIL: Bob can read Alice''s skills'; end if;
  if (select count(*) from public.evidence) <> 0 then raise exception 'FAIL: Bob can read Alice''s evidence'; end if;
end $$;

-- Bob tries to change / delete Alice's skill: RLS makes these affect 0 rows.
update public.skills set name = 'Hacked' where id = 'cccccccc-0000-4000-8000-000000000003';
delete from public.skills where id = 'cccccccc-0000-4000-8000-000000000003';

-- Bob tries to attach evidence to Alice's skill: must fail (RLS / composite FK).
do $$ begin
  begin
    insert into public.evidence (skill_id, user_id, text)
    values ('cccccccc-0000-4000-8000-000000000003', 'bbbbbbbb-0000-4000-8000-000000000002', 'injected');
    raise exception 'FAIL: Bob attached evidence to Alice''s skill';
  exception when foreign_key_violation or insufficient_privilege then
    null; -- expected
  end;
end $$;

-- Bob tries to insert a row owned by Alice: must fail (with check).
do $$ begin
  begin
    insert into public.skills (user_id, name, status)
    values ('aaaaaaaa-0000-4000-8000-000000000001', 'Spoofed', 'unknown');
    raise exception 'FAIL: Bob inserted a skill for Alice';
  exception when insufficient_privilege then
    null; -- expected (new row violates row-level security policy)
  end;
end $$;

-- Bob replacing his own profile must not touch Alice's rows.
select public.replace_profile('{"skills":[]}'::jsonb);

-- Back to Alice: her data is intact.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$ begin
  if (select name from public.skills where id = 'cccccccc-0000-4000-8000-000000000003') is distinct from 'Rust' then
    raise exception 'FAIL: Alice''s skill was modified by Bob';
  end if;
  if (select count(*) from public.evidence) <> 1 then raise exception 'FAIL: Alice''s evidence changed'; end if;
end $$;

-- Anonymous role sees nothing.
reset role;
set local role anon;
do $$ begin
  begin
    perform count(*) from public.skills;
    raise exception 'FAIL: anon can query skills';
  exception when insufficient_privilege then
    null; -- expected
  end;
end $$;

select 'RLS isolation checks passed' as result;
rollback;
