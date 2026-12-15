-- Test project only, after 0001 and 0020. NOT RUN against live Supabase.
begin;
insert into auth.users(id,email) values ('aaaaaaaa-0000-4000-8000-0000000000a1','alice.portfolio@example.com'),('bbbbbbbb-0000-4000-8000-0000000000b2','bob.portfolio@example.com');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-0000000000a1","role":"authenticated"}',true);
insert into public.projects(id,name) values ('cccccccc-0000-4000-8000-0000000000c1','Example');
insert into public.recommendations(id,kind,title,rationale,skill_names,project_id,estimated_hours) values ('dddddddd-0000-4000-8000-0000000000d1','improve-project','Practice SQL','Confirmed by user',array['SQL'],'cccccccc-0000-4000-8000-0000000000c1',6);
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-0000-4000-8000-0000000000b2","role":"authenticated"}',true);
do $$ declare n integer; begin
 if exists(select 1 from public.recommendations) then raise exception 'FAIL: foreign read'; end if;
 update public.recommendations set title='Changed'; get diagnostics n = row_count;
 if n <> 0 then raise exception 'FAIL: foreign update'; end if;
 delete from public.recommendations; get diagnostics n = row_count;
 if n <> 0 then raise exception 'FAIL: foreign delete'; end if;
 begin
  insert into public.recommendations(kind,title,rationale,skill_names,project_id) values ('improve-project','Foreign','Invalid',array['SQL'],'cccccccc-0000-4000-8000-0000000000c1');
  raise exception 'FAIL: foreign project';
 exception when foreign_key_violation or insufficient_privilege then null; end;
 begin
  insert into public.recommendations(user_id,kind,title,rationale,skill_names) values ('aaaaaaaa-0000-4000-8000-0000000000a1','add-evidence','Foreign','Invalid',array['SQL']);
  raise exception 'FAIL: foreign owner';
 exception when insufficient_privilege then null; end;
end $$;
rollback;
