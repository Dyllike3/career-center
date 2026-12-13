-- 0001_profile — Partner A — Career Profile tables, RLS, replace_profile().
-- Status: written 2026-12-12, NOT yet applied to a real Supabase project.
-- Conventions: docs/database-schema.md. Policies follow the Supabase RLS
-- guide: one policy per operation, `to authenticated`, `(select auth.uid())`.

-- ---------------------------------------------------------------------------
-- skills
-- ---------------------------------------------------------------------------
create table public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  status text not null check (status in ('demonstrated', 'self-reported', 'confirmed-gap', 'unknown')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- lets evidence reference (skill_id, user_id) so owners always match
  unique (id, user_id)
);
create unique index skills_user_name_key on public.skills (user_id, lower(btrim(name)));
create index skills_user_id_idx on public.skills (user_id);

-- ---------------------------------------------------------------------------
-- evidence
-- ---------------------------------------------------------------------------
create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  skill_id uuid not null,
  text text not null check (char_length(btrim(text)) between 1 and 1000),
  url text check (url is null or (char_length(url) <= 2000 and url ~* '^https?://')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  foreign key (skill_id, user_id) references public.skills (id, user_id) on delete cascade
);
create index evidence_user_id_idx on public.evidence (user_id);
create index evidence_skill_id_idx on public.evidence (skill_id);

-- ---------------------------------------------------------------------------
-- experiences and projects (schema now; UI in issue #6)
-- ---------------------------------------------------------------------------
create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  organization text not null check (char_length(btrim(organization)) between 1 and 200),
  start_date date,
  end_date date,
  description text check (description is null or char_length(description) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);
create index experiences_user_id_idx on public.experiences (user_id);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  description text check (description is null or char_length(description) <= 4000),
  url text check (url is null or (char_length(url) <= 2000 and url ~* '^https?://')),
  skill_names text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_user_id_idx on public.projects (user_id);

-- ---------------------------------------------------------------------------
-- Row level security: owner-only access for every table
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['skills', 'evidence', 'experiences', 'projects'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)',
      t || '_select_own', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)',
      t || '_insert_own', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      t || '_update_own', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id)',
      t || '_delete_own', t);
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- replace_profile(p_profile jsonb): atomically replace the caller's skills
-- and evidence. SECURITY INVOKER, so RLS applies; always uses auth.uid().
-- The app validates first (validateProfileInput); this re-checks key rules.
-- ---------------------------------------------------------------------------
create or replace function public.replace_profile(p_profile jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_skill jsonb;
  v_evidence jsonb;
  v_skill_pos integer := 0;
  v_ev_pos integer;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  -- Serialize concurrent saves for the same user (two tabs, retries); without
  -- this, READ COMMITTED lets two replaces merge instead of replace.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  if jsonb_typeof(p_profile -> 'skills') is distinct from 'array' then
    raise exception 'profile.skills must be an array' using errcode = '22023';
  end if;
  if jsonb_array_length(p_profile -> 'skills') > 200 then
    raise exception 'too many skills' using errcode = '22023';
  end if;

  delete from public.skills where user_id = v_user; -- evidence cascades

  for v_skill in select * from jsonb_array_elements(p_profile -> 'skills') loop
    if v_skill ->> 'status' = 'demonstrated'
       and coalesce(jsonb_array_length(v_skill -> 'evidence'), 0) = 0 then
      -- No skill name in the message: it is user data and would reach logs.
      raise exception 'demonstrated skill needs evidence' using errcode = '22023';
    end if;

    insert into public.skills (id, user_id, name, status, position)
    values ((v_skill ->> 'id')::uuid, v_user, btrim(v_skill ->> 'name'), v_skill ->> 'status', v_skill_pos);

    v_ev_pos := 0;
    for v_evidence in select * from jsonb_array_elements(coalesce(v_skill -> 'evidence', '[]'::jsonb)) loop
      insert into public.evidence (id, user_id, skill_id, text, url, position)
      values (
        (v_evidence ->> 'id')::uuid,
        v_user,
        (v_skill ->> 'id')::uuid,
        btrim(v_evidence ->> 'text'),
        nullif(btrim(coalesce(v_evidence ->> 'url', '')), ''),
        v_ev_pos
      );
      v_ev_pos := v_ev_pos + 1;
    end loop;

    v_skill_pos := v_skill_pos + 1;
  end loop;
end;
$$;

revoke all on function public.replace_profile(jsonb) from public, anon;
grant execute on function public.replace_profile(jsonb) to authenticated;
