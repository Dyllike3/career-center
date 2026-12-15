-- Run before real demo use (or in a disposable test project). All changes roll back.
begin;
do $$ begin
 if (select calls from career_center_private.ai_demo_quota where singleton) <> 0 then raise exception 'Quota already in use; do not run this fixture'; end if;
 if has_function_privilege('anon','public.reserve_ai_call()','EXECUTE') or
    not has_function_privilege('authenticated','public.reserve_ai_call()','EXECUTE') or
    has_table_privilege('authenticated','career_center_private.ai_demo_quota','SELECT,INSERT,UPDATE,DELETE,TRUNCATE') then
   raise exception 'Unexpected grants';
 end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"role":"authenticated"}',true);
do $$ begin if public.reserve_ai_call() then raise exception 'Missing identity allowed'; end if; end $$;
do $$ declare n integer; i integer; uid text; begin
 for n in 1..4 loop
  uid := 'aaaaaaaa-0000-4000-8000-' || lpad(n::text,12,'0');
  perform set_config('request.jwt.claims',json_build_object('sub',uid,'role','authenticated')::text,true);
  for i in 1..8 loop
   if public.reserve_ai_call() is distinct from (n<4 or i<=6) then raise exception 'Unexpected reservation at fixture % attempt %',n,i; end if;
  end loop;
  if public.reserve_ai_call() then raise exception 'Quota exceeded'; end if;
 end loop;
end $$;
reset role;
do $$ begin if (select calls from career_center_private.ai_demo_quota where singleton) <> 30 then raise exception 'Global cap not enforced'; end if; end $$;
rollback;
select calls as reservations_after_rollback,
       (select count(*) from jsonb_object_keys(per_user)) as users_after_rollback
from career_center_private.ai_demo_quota;
