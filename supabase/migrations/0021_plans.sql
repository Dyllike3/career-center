-- Partner B #14. Live execution unverified.
create table public.action_plans (
 id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 target_job_id uuid, hours_per_week integer not null check(hours_per_week between 1 and 40), weeks integer not null check(weeks between 1 and 52),
 created_at timestamptz not null default now(), unique(id,user_id),
 foreign key(target_job_id,user_id) references public.target_jobs(id,user_id) on delete set null (target_job_id)
);
create index action_plans_user_id_idx on public.action_plans(user_id,created_at desc);
create table public.action_items (
 id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 plan_id uuid not null, recommendation_id uuid,
 title text not null check(char_length(btrim(title)) between 1 and 600), estimated_hours numeric not null check(estimated_hours > 0 and estimated_hours <= 200),
 due_date date not null check(due_date between '1900-01-01' and '2201-12-31'), status text not null default 'todo' check(status in ('todo','in-progress','done','dropped')),
 position integer not null check(position between 0 and 2499), unique(plan_id,position),
 foreign key(plan_id,user_id) references public.action_plans(id,user_id) on delete cascade,
 foreign key(recommendation_id,user_id) references public.recommendations(id,user_id)
);
create index action_items_user_id_idx on public.action_items(user_id,plan_id);
create function public.enforce_plan_budget() returns trigger language plpgsql security invoker set search_path='' as $$
declare p public.action_plans; total numeric; weekly numeric; dates integer; begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.plan_id::text,0));
 select * into p from public.action_plans where id=new.plan_id and user_id=new.user_id;
 if not found then raise exception 'Invalid plan' using errcode='23503'; end if;
 select coalesce(sum(estimated_hours),0) into total from public.action_items where plan_id=new.plan_id and id<>new.id;
 select coalesce(sum(estimated_hours),0) into weekly from public.action_items where plan_id=new.plan_id and id<>new.id and due_date=new.due_date;
 select count(distinct due_date) into dates from (select due_date from public.action_items where plan_id=new.plan_id and id<>new.id union all select new.due_date) d;
 if total+new.estimated_hours>p.hours_per_week*p.weeks or weekly+new.estimated_hours>p.hours_per_week or dates>p.weeks then raise exception 'Plan capacity exceeded' using errcode='23514'; end if;
 return new;
end; $$;
create trigger action_item_budget before insert or update on public.action_items for each row execute function public.enforce_plan_budget();
create function public.protect_plan_budget() returns trigger language plpgsql security invoker set search_path='' as $$ begin
 if (select coalesce(sum(estimated_hours),0) from public.action_items where plan_id=new.id)>new.hours_per_week*new.weeks or exists(select 1 from public.action_items where plan_id=new.id group by due_date having sum(estimated_hours)>new.hours_per_week) or (select count(distinct due_date) from public.action_items where plan_id=new.id)>new.weeks then raise exception 'Plan capacity exceeded' using errcode='23514'; end if;
 return new;
end; $$;
create trigger plan_budget_update before update on public.action_plans for each row execute function public.protect_plan_budget();
alter table public.action_plans enable row level security;
alter table public.action_items enable row level security;
revoke all on public.action_plans,public.action_items from anon;
revoke update on public.action_plans,public.action_items from authenticated;
grant select,insert,delete on public.action_plans,public.action_items to authenticated;
grant update(status) on public.action_items to authenticated;
do $$ declare t text; begin foreach t in array array['action_plans','action_items'] loop
 execute format('create policy %I on public.%I for select to authenticated using ((select auth.uid())=user_id)',t||'_select',t);
 execute format('create policy %I on public.%I for insert to authenticated with check ((select auth.uid())=user_id)',t||'_insert',t);
 execute format('create policy %I on public.%I for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id)',t||'_update',t);
 execute format('create policy %I on public.%I for delete to authenticated using ((select auth.uid())=user_id)',t||'_delete',t);
end loop; end $$;
create function public.create_action_plan(p_plan jsonb) returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if jsonb_typeof(p_plan->'items') is distinct from 'array' or jsonb_array_length(p_plan->'items') not between 1 and 2500 then raise exception 'Invalid items' using errcode='23514'; end if;
 insert into public.action_plans(id,user_id,target_job_id,hours_per_week,weeks,created_at) values ((p_plan->>'id')::uuid,auth.uid(),(p_plan->>'targetJobId')::uuid,(p_plan->>'hoursPerWeek')::integer,(p_plan->>'weeks')::integer,(p_plan->>'createdAt')::timestamptz);
 insert into public.action_items(id,user_id,plan_id,recommendation_id,title,estimated_hours,due_date,status,position)
 select (item->>'id')::uuid,auth.uid(),(p_plan->>'id')::uuid,(item->>'recommendationId')::uuid,item->>'title',(item->>'estimatedHours')::numeric,(item->>'dueDate')::date,item->>'status',ordinality-1 from jsonb_array_elements(p_plan->'items') with ordinality as x(item,ordinality);
end; $$;
revoke all on function public.create_action_plan(jsonb) from public,anon;
grant execute on function public.create_action_plan(jsonb) to authenticated;
