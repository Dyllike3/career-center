-- 0011_job_requirements — Partner B — requirements saved for a target job, RLS (issue #11).
-- Status: written 2026-12-13, NOT yet applied to a real Supabase project.
-- Depends on 0010_jobs.sql (target_jobs, unique (id, user_id)).
-- Check constraints mirror src/lib/jobRequirements.ts (name 1-100 characters, importance
-- required|preferred, quote at most 300). JavaScript counts UTF-16 units and SQL counts
-- characters, so the app is never looser than these checks.
-- Rows are only created after the user confirms an AI proposal (or a manual choice): the
-- application never inserts unconfirmed AI output.

create table public.job_requirements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target_job_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  importance text not null check (importance in ('required', 'preferred')),
  source_quote text check (source_quote is null or char_length(source_quote) <= 300),
  created_at timestamptz not null default now(),
  -- the job must belong to the same user, and requirements go away with the job
  foreign key (target_job_id, user_id)
    references public.target_jobs (id, user_id) on delete cascade
);
create index job_requirements_job_idx on public.job_requirements (target_job_id, created_at);
-- one requirement per name per job, ignoring case
create unique index job_requirements_name_uniq
  on public.job_requirements (target_job_id, lower(btrim(name)));

-- Hard cap of 50 requirements per job (the app checks first for a friendly message). The
-- advisory lock serializes concurrent inserts for one job, so two requests at 49 rows cannot
-- both succeed. SECURITY INVOKER: RLS still applies, and only the user's own rows count.
create or replace function public.enforce_job_requirements_limit()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.target_job_id::text, 11));
  if (select count(*) from public.job_requirements where target_job_id = new.target_job_id) >= 50 then
    raise exception 'job requirement limit reached' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger job_requirements_limit
  before insert on public.job_requirements
  for each row execute function public.enforce_job_requirements_limit();

alter table public.job_requirements enable row level security;
revoke all on table public.job_requirements from anon, authenticated;
grant select, insert, update, delete on table public.job_requirements to authenticated;

create policy job_requirements_select_own on public.job_requirements
  for select to authenticated using ((select auth.uid()) = user_id);
create policy job_requirements_insert_own on public.job_requirements
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy job_requirements_update_own on public.job_requirements
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy job_requirements_delete_own on public.job_requirements
  for delete to authenticated using ((select auth.uid()) = user_id);
