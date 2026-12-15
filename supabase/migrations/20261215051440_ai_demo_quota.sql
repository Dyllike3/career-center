-- Lifetime demo allowance shared by both real extraction endpoints and all
-- deployments using this database. No resume/JD content or keys are stored.
create schema career_center_private;
revoke all on schema career_center_private from public, anon, authenticated;
grant usage on schema career_center_private to authenticated;

create table career_center_private.ai_demo_quota (
  singleton boolean primary key default true check (singleton),
  calls integer not null default 0 check (calls between 0 and 30),
  per_user jsonb not null default '{}'::jsonb check (jsonb_typeof(per_user) = 'object')
);
insert into career_center_private.ai_demo_quota (singleton) values (true);
alter table career_center_private.ai_demo_quota enable row level security;
revoke all on table career_center_private.ai_demo_quota from public, anon, authenticated;

-- The conditional UPDATE locks the singleton row and rechecks both limits
-- atomically under concurrent requests. It does not accept a client user ID.
-- Reservations are never refunded automatically, even after network failures.
create function career_center_private.reserve_ai_call()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid text := auth.uid()::text;
begin
  if uid is null then
    return false;
  end if;
  update career_center_private.ai_demo_quota
  set calls = calls + 1,
      per_user = pg_catalog.jsonb_set(
        per_user, array[uid], pg_catalog.to_jsonb(coalesce((per_user ->> uid)::integer, 0) + 1), true
      )
  where singleton
    and calls < 30
    and coalesce((per_user ->> uid)::integer, 0) < 8;
  return found;
end;
$$;
revoke all on function career_center_private.reserve_ai_call() from public, anon, authenticated;
grant execute on function career_center_private.reserve_ai_call() to authenticated;

-- Only the unprivileged wrapper is in the exposed API schema.
create function public.reserve_ai_call()
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select career_center_private.reserve_ai_call();
$$;
revoke all on function public.reserve_ai_call() from public, anon, authenticated;
grant execute on function public.reserve_ai_call() to authenticated;
