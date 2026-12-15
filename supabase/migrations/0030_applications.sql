-- Partner B #15. Live execution unverified.
create table public.applications (
 id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 target_job_id uuid, company text not null check(char_length(btrim(company)) between 1 and 150), role text not null check(char_length(btrim(role)) between 1 and 150),
 stage text not null default 'saved' check(stage in ('saved','applied','interviewing','offer','rejected','withdrawn')),
 applied_on date check(applied_on between '1900-01-01' and '2201-12-31'), notes text check(char_length(notes)<=4000), updated_at timestamptz not null default now(),
 foreign key(target_job_id,user_id) references public.target_jobs(id,user_id) on delete set null(target_job_id)
);
create index applications_user_id_idx on public.applications(user_id,updated_at desc);
alter table public.applications enable row level security;
revoke all on public.applications from anon;
grant select,insert,update,delete on public.applications to authenticated;
create policy applications_select on public.applications for select to authenticated using ((select auth.uid())=user_id);
create policy applications_insert on public.applications for insert to authenticated with check ((select auth.uid())=user_id);
create policy applications_update on public.applications for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy applications_delete on public.applications for delete to authenticated using ((select auth.uid())=user_id);
