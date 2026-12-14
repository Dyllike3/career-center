-- 0010_jobs — Partner B — target_jobs table, RLS (issue #10).
-- Status: written 2026-12-13, NOT yet applied to a real Supabase project.
-- Conventions: docs/database-schema.md. Check constraints mirror src/lib/jobs.ts
-- (title 1-150, company 150, url http(s) 2000, description 20000).
-- job_requirements arrives with issue #11 as 0011_job_requirements.sql.
-- Limits: JavaScript counts UTF-16 units and SQL counts characters, so the app is never
-- looser than these checks. updated_at is set by the app on update (no trigger).

create table public.target_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 150),
  company text check (company is null or char_length(company) <= 150),
  url text check (url is null or (char_length(url) <= 2000 and url ~* '^https?://')),
  description text check (description is null or char_length(description) <= 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- lets later tables reference (target_job_id, user_id) so owners always match
  unique (id, user_id)
);
create index target_jobs_user_id_idx on public.target_jobs (user_id, created_at desc);

-- Hard cap of 100 jobs per user (the app checks first for a friendly message). The
-- advisory lock serializes concurrent inserts for one user, so two requests at 99 jobs
-- cannot both succeed. SECURITY INVOKER: RLS still applies, and only the user's own rows count.
create or replace function public.enforce_target_jobs_limit()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 10));
  if (select count(*) from public.target_jobs where user_id = new.user_id) >= 100 then
    raise exception 'target job limit reached' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger target_jobs_limit
  before insert on public.target_jobs
  for each row execute function public.enforce_target_jobs_limit();

alter table public.target_jobs enable row level security;
revoke all on table public.target_jobs from anon, authenticated;
grant select, insert, update, delete on table public.target_jobs to authenticated;

create policy target_jobs_select_own on public.target_jobs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy target_jobs_insert_own on public.target_jobs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy target_jobs_update_own on public.target_jobs
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy target_jobs_delete_own on public.target_jobs
  for delete to authenticated using ((select auth.uid()) = user_id);
