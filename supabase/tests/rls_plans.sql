-- Test project only, after 0001/0010/0020/0021. NOT RUN against live Supabase.
begin;
insert into auth.users(id,email) values ('aaaaaaaa-0000-4000-8000-0000000000a1','alice.plan@example.com'),('bbbbbbbb-0000-4000-8000-0000000000b2','bob.plan@example.com');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-0000000000a1","role":"authenticated"}',true);
insert into public.action_plans(id,hours_per_week,weeks) values ('cccccccc-0000-4000-8000-0000000000c1',4,1);
insert into public.action_items(id,plan_id,title,estimated_hours,due_date,position) values ('dddddddd-0000-4000-8000-0000000000d1','cccccccc-0000-4000-8000-0000000000c1','Practice',4,'2026-12-20',0);
do $$ begin
 begin
  insert into public.action_items(plan_id,title,estimated_hours,due_date,position) values ('cccccccc-0000-4000-8000-0000000000c1','Overflow',1,'2026-12-20',1);
  raise exception 'FAIL: capacity bypass';
 exception when check_violation then null; end;
end $$;
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-0000-4000-8000-0000000000b2","role":"authenticated"}',true);
do $$ declare n integer; begin
 if exists(select 1 from public.action_plans) or exists(select 1 from public.action_items) then raise exception 'FAIL: foreign read'; end if;
 update public.action_items set status='done';get diagnostics n=row_count;if n<>0 then raise exception 'FAIL: foreign update';end if;
 delete from public.action_plans;get diagnostics n=row_count;if n<>0 then raise exception 'FAIL: foreign delete';end if;
 begin
 insert into public.action_items(plan_id,title,estimated_hours,due_date,position) values ('cccccccc-0000-4000-8000-0000000000c1','Foreign',1,'2026-12-20',1);
 raise exception 'FAIL: foreign plan reference';
 exception when foreign_key_violation or insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-0000000000a1","role":"authenticated"}',true);
update public.action_items set status='done' where id='dddddddd-0000-4000-8000-0000000000d1';
do $$ declare payload jsonb; begin
 if not exists(select 1 from public.action_items where status='done') then raise exception 'FAIL: owner status update';end if;
 begin update public.action_items set title='Changed';raise exception 'FAIL: immutable field update';exception when insufficient_privilege then null;end;
 foreach payload in array array['{}'::jsonb,'{"items":null}'::jsonb] loop
  begin perform public.create_action_plan(payload);raise exception 'FAIL: empty RPC accepted';exception when check_violation then null;end;
 end loop;
 begin
  perform public.create_action_plan('{"id":"eeeeeeee-0000-4000-8000-0000000000e1","hoursPerWeek":4,"weeks":1,"createdAt":"2026-12-13T00:00:00Z","items":[{"id":"ffffffff-0000-4000-8000-0000000000f1","title":"Invalid","estimatedHours":0,"dueDate":"2026-12-20","status":"todo"}]}'::jsonb);
  raise exception 'FAIL: invalid RPC accepted';
 exception when check_violation then null;end;
 if exists(select 1 from public.action_plans where id='eeeeeeee-0000-4000-8000-0000000000e1') then raise exception 'FAIL: partial RPC persisted';end if;
end $$;
rollback;
