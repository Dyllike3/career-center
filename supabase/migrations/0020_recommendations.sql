-- Partner B #13. Written locally; live Supabase verification pending.
create function public.valid_recommendation_skills(names text[]) returns boolean
language sql immutable set search_path = '' as $$
  select cardinality(names) between 1 and 50 and not exists (
    select 1 from unnest(names) n where n is null or char_length(btrim(n)) not between 1 and 100
  );
$$;
create table public.recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('improve-project','new-project','learn','add-evidence')),
  title text not null check (char_length(btrim(title)) between 1 and 500),
  rationale text not null check (char_length(btrim(rationale)) between 1 and 2000),
  skill_names text[] not null check (public.valid_recommendation_skills(skill_names)),
  project_id uuid references public.projects(id) on delete cascade,
  estimated_hours numeric check (estimated_hours > 0 and estimated_hours <= 200),
  created_at timestamptz not null default now(),
  unique(id,user_id),
  check ((kind = 'improve-project') = (project_id is not null))
);
create index recommendations_user_id_idx on public.recommendations(user_id,created_at);
create function public.recommendation_project_owner() returns trigger
language plpgsql security invoker set search_path = '' as $$ begin
  if new.project_id is not null and not exists(select 1 from public.projects where id = new.project_id and user_id = new.user_id) then
    raise exception 'Invalid project reference' using errcode = '23503';
  end if;
  return new;
end; $$;
create trigger recommendation_project_owner before insert or update on public.recommendations for each row execute function public.recommendation_project_owner();
alter table public.recommendations enable row level security;
revoke all on public.recommendations from anon;
grant select,insert,update,delete on public.recommendations to authenticated;
create policy recommendations_select on public.recommendations for select to authenticated using ((select auth.uid()) = user_id);
create policy recommendations_insert on public.recommendations for insert to authenticated with check ((select auth.uid()) = user_id);
create policy recommendations_update on public.recommendations for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy recommendations_delete on public.recommendations for delete to authenticated using ((select auth.uid()) = user_id);
