-- RLS isolation check for 0011_job_requirements. Run in the Supabase SQL editor (as the
-- postgres role) AFTER applying 0001, 0010 and 0011, on a test project only. Creates two
-- fictional users, acts as each via request.jwt.claims, and raises an exception on the first
-- failure. Everything is rolled back. Status: written 2026-12-13, NOT yet run (no project).

begin;

insert into auth.users (id, email)
values
  ('aaaaaaaa-0000-4000-8000-0000000000a1', 'alice.reqs@example.com'),
  ('bbbbbbbb-0000-4000-8000-0000000000b2', 'bob.reqs@example.com');

-- Act as Alice
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-0000000000a1","role":"authenticated"}', true);

insert into public.target_jobs (id, title) values ('cccccccc-0000-4000-8000-0000000000c1', 'Frontend Engineer');
insert into public.job_requirements (id, target_job_id, name, importance, source_quote)
values ('dddddddd-0000-4000-8000-0000000000d1', 'cccccccc-0000-4000-8000-0000000000c1', 'React', 'required', 'Required: React.');

do $$ begin
  if (select count(*) from public.job_requirements) <> 1 then raise exception 'FAIL: Alice should see her 1 requirement'; end if;
end $$;

-- Alice cannot insert a requirement owned by Bob, nor under a job she does not own
do $$ begin
  begin
    insert into public.job_requirements (user_id, target_job_id, name, importance)
    values ('bbbbbbbb-0000-4000-8000-0000000000b2', 'cccccccc-0000-4000-8000-0000000000c1', 'Planted', 'required');
    raise exception 'FAIL: Alice inserted a requirement as Bob';
  exception when insufficient_privilege or check_violation or foreign_key_violation then null;
  end;
end $$;

-- Check constraints, uniqueness, and ownership change
do $$ begin
  begin
    insert into public.job_requirements (target_job_id, name, importance)
    values ('cccccccc-0000-4000-8000-0000000000c1', 'Go', 'critical');
    raise exception 'FAIL: unknown importance accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.job_requirements (target_job_id, name, importance)
    values ('cccccccc-0000-4000-8000-0000000000c1', '   ', 'required');
    raise exception 'FAIL: blank name accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.job_requirements (target_job_id, name, importance)
    values ('cccccccc-0000-4000-8000-0000000000c1', repeat('n', 101), 'required');
    raise exception 'FAIL: 101-character name accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.job_requirements (target_job_id, name, importance, source_quote)
    values ('cccccccc-0000-4000-8000-0000000000c1', 'Quoted', 'required', repeat('q', 301));
    raise exception 'FAIL: 301-character quote accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.job_requirements (target_job_id, name, importance)
    values ('cccccccc-0000-4000-8000-0000000000c1', ' react ', 'preferred');
    raise exception 'FAIL: duplicate name (different case) accepted';
  exception when unique_violation then null;
  end;
  begin
    update public.job_requirements set user_id = 'bbbbbbbb-0000-4000-8000-0000000000b2' where name = 'React';
    raise exception 'FAIL: Alice moved a requirement to Bob';
  exception when insufficient_privilege or check_violation or foreign_key_violation then null;
  end;
end $$;

-- The 50-per-job cap: Alice already has 1; adding 49 reaches 50, the 51st must fail
insert into public.job_requirements (target_job_id, name, importance)
select 'cccccccc-0000-4000-8000-0000000000c1', 'Skill ' || g, 'preferred' from generate_series(1, 49) g;
do $$ begin
  begin
    insert into public.job_requirements (target_job_id, name, importance)
    values ('cccccccc-0000-4000-8000-0000000000c1', 'One too many', 'preferred');
    raise exception 'FAIL: 51st requirement accepted';
  exception when check_violation then null;
  end;
end $$;

-- Act as Bob
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-4000-8000-0000000000b2","role":"authenticated"}', true);

do $$ begin
  if (select count(*) from public.job_requirements) <> 0 then raise exception 'FAIL: Bob can read Alice requirements'; end if;
  -- Bob cannot attach a requirement to Alice's job (composite foreign key + RLS)
  begin
    insert into public.job_requirements (target_job_id, name, importance)
    values ('cccccccc-0000-4000-8000-0000000000c1', 'Bob was here', 'required');
    raise exception 'FAIL: Bob added a requirement to Alice''s job';
  exception when insufficient_privilege or check_violation or foreign_key_violation then null;
  end;
end $$;

update public.job_requirements set name = 'Hacked';
do $$ begin
  if exists (select 1 from public.job_requirements where name = 'Hacked') then raise exception 'FAIL: Bob updated Alice requirement'; end if;
end $$;
delete from public.job_requirements;

-- Anonymous users get nothing
reset role;
set local role anon;
do $$ begin
  begin
    perform 1 from public.job_requirements;
    raise exception 'FAIL: anon can select';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Back to Alice: her rows survived Bob's attempts, and deleting the job removes them
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
do $$ begin
  if (select count(*) from public.job_requirements) <> 50 then raise exception 'FAIL: Alice requirements changed by Bob'; end if;
end $$;
delete from public.target_jobs where id = 'cccccccc-0000-4000-8000-0000000000c1';
do $$ begin
  if (select count(*) from public.job_requirements) <> 0 then raise exception 'FAIL: requirements survived job deletion'; end if;
end $$;

rollback;
select 'rls_job_requirements: all checks passed' as result;
