-- RLS isolation check for 0010_jobs. Run in the Supabase SQL editor (as the postgres
-- role) AFTER applying 0001 and 0010, on a test project only. Creates two fictional users,
-- acts as each via request.jwt.claims, and raises an exception on the first failure.
-- Everything is rolled back. Status: written 2026-12-13, NOT yet run (no project).

begin;

insert into auth.users (id, email)
values
  ('aaaaaaaa-0000-4000-8000-0000000000a1', 'alice.jobs@example.com'),
  ('bbbbbbbb-0000-4000-8000-0000000000b2', 'bob.jobs@example.com');

-- Act as Alice
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-0000000000a1","role":"authenticated"}', true);

insert into public.target_jobs (id, title, company)
values ('cccccccc-0000-4000-8000-0000000000c1', 'Frontend Engineer', 'Example Corp');

do $$ begin
  if (select count(*) from public.target_jobs) <> 1 then raise exception 'FAIL: Alice should see her 1 job'; end if;
end $$;

-- Alice cannot insert a row owned by Bob
do $$ begin
  begin
    insert into public.target_jobs (user_id, title) values ('bbbbbbbb-0000-4000-8000-0000000000b2', 'Planted');
    raise exception 'FAIL: Alice inserted a job as Bob';
  exception when insufficient_privilege or check_violation then null;
  end;
end $$;

-- Check constraints mirror the app validators
do $$ begin
  begin
    insert into public.target_jobs (title, url) values ('Bad url', 'javascript:alert(1)');
    raise exception 'FAIL: non-http url accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.target_jobs (title) values ('   ');
    raise exception 'FAIL: blank title accepted';
  exception when check_violation then null;
  end;
end $$;

-- Length limits and the duplicate-id guard (as Alice)
do $$ begin
  begin
    insert into public.target_jobs (title) values (repeat('t', 151));
    raise exception 'FAIL: 151-character title accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.target_jobs (title, company) values ('T', repeat('c', 151));
    raise exception 'FAIL: 151-character company accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.target_jobs (title, url) values ('T', 'https://example.com/' || repeat('u', 2000));
    raise exception 'FAIL: over-long url accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.target_jobs (title, description) values ('T', repeat('d', 20001));
    raise exception 'FAIL: over-long description accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.target_jobs (id, title) values ('cccccccc-0000-4000-8000-0000000000c1', 'Duplicate id');
    raise exception 'FAIL: duplicate id accepted';
  exception when unique_violation then null;
  end;
end $$;

-- The per-user cap: Alice has 1 job, so 99 more are allowed and the 101st is refused
do $$ begin
  insert into public.target_jobs (title) select 'Bulk ' || g from generate_series(1, 99) g;
  begin
    insert into public.target_jobs (title) values ('Job 101');
    raise exception 'FAIL: 101st job accepted';
  exception when check_violation then null;
  end;
end $$;
-- remove the bulk rows so the later "Alice sees her one job" checks stay simple
delete from public.target_jobs where title like 'Bulk %';

-- Act as Bob
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-4000-8000-0000000000b2","role":"authenticated"}', true);

do $$ begin
  if (select count(*) from public.target_jobs) <> 0 then raise exception 'FAIL: Bob can see Alice''s jobs'; end if;
end $$;

do $$ declare n integer; begin
  update public.target_jobs set title = 'Hacked' where id = 'cccccccc-0000-4000-8000-0000000000c1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob updated Alice''s job'; end if;
  delete from public.target_jobs where id = 'cccccccc-0000-4000-8000-0000000000c1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob deleted Alice''s job'; end if;
end $$;

-- Bob cannot hand a row of his own to Alice, nor take over Alice's row by changing user_id
insert into public.target_jobs (id, title) values ('dddddddd-0000-4000-8000-0000000000d1', 'Bob job');
do $$ begin
  begin
    update public.target_jobs set user_id = 'aaaaaaaa-0000-4000-8000-0000000000a1'
      where id = 'dddddddd-0000-4000-8000-0000000000d1';
    raise exception 'FAIL: Bob moved his row to Alice';
  exception when insufficient_privilege or check_violation then null;
  end;
end $$;

-- Back to Alice: her job is untouched
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
do $$ begin
  if (select title from public.target_jobs) <> 'Frontend Engineer' then raise exception 'FAIL: Alice''s job changed'; end if;
end $$;

-- anon has no access
reset role;
set local role anon;
do $$ begin
  begin
    perform count(*) from public.target_jobs;
    raise exception 'FAIL: anon can read target_jobs';
  exception when insufficient_privilege then null;
  end;
end $$;

rollback;
select 'rls_jobs: all checks passed (rolled back)' as result;
