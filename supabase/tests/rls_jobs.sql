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
