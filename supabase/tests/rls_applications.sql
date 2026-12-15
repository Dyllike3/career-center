-- Test project only after 0001/0010/0030. NOT RUN against live Supabase.
begin;
insert into auth.users(id,email) values ('aaaaaaaa-0000-4000-8000-0000000000a1','alice.application@example.com'),('bbbbbbbb-0000-4000-8000-0000000000b2','bob.application@example.com');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-0000000000a1","role":"authenticated"}',true);
insert into public.target_jobs(id,title) values('cccccccc-0000-4000-8000-0000000000c1','Target');
insert into public.applications(id,company,role,target_job_id) values('dddddddd-0000-4000-8000-0000000000d1','Example','Developer','cccccccc-0000-4000-8000-0000000000c1');
update public.applications set stage='interviewing',applied_on='2026-12-13',notes='Fictional';
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-0000-4000-8000-0000000000b2","role":"authenticated"}',true);
do $$ declare n integer;begin
 if exists(select 1 from public.applications) then raise exception 'FAIL: foreign read';end if;
 update public.applications set notes='Changed';get diagnostics n=row_count;if n<>0 then raise exception 'FAIL: foreign update';end if;
 delete from public.applications;get diagnostics n=row_count;if n<>0 then raise exception 'FAIL: foreign delete';end if;
 begin insert into public.applications(company,role,target_job_id) values('Foreign','Invalid','cccccccc-0000-4000-8000-0000000000c1');raise exception 'FAIL: foreign job';exception when foreign_key_violation then null;end;
 begin insert into public.applications(user_id,company,role) values('aaaaaaaa-0000-4000-8000-0000000000a1','Foreign','Invalid');raise exception 'FAIL: foreign owner';exception when insufficient_privilege then null;end;
 begin insert into public.applications(company,role,stage) values('Invalid','Stage','hired');raise exception 'FAIL: invalid stage';exception when check_violation then null;end;
end $$;
rollback;
