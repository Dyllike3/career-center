-- Read-only privilege regression: run after all migrations, including the
-- live privilege hardening migration. No fixture rows or real data are modified.
do $$
declare t text;
begin
  foreach t in array array['skills','evidence','experiences','projects','interview_answers',
    'target_jobs','job_requirements','recommendations','action_plans','action_items','applications'] loop
    if has_table_privilege('authenticated', format('public.%I',t), 'TRUNCATE,REFERENCES,TRIGGER') then
      raise exception 'Unexpected table-level privilege for authenticated on %', t;
    end if;
    if has_table_privilege('anon', format('public.%I',t), 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') then
      raise exception 'Unexpected table access for anon on %', t;
    end if;
    if not (has_table_privilege('authenticated',format('public.%I',t),'SELECT') and
            has_table_privilege('authenticated',format('public.%I',t),'INSERT') and
            has_table_privilege('authenticated',format('public.%I',t),'DELETE')) then
      raise exception 'Required DML privilege missing on %',t;
    end if;
  end loop;
  if not has_column_privilege('authenticated','public.action_items','status','UPDATE') or
      has_column_privilege('authenticated','public.action_items','title','UPDATE') then
    raise exception 'Unexpected action_items update privileges';
  end if;
  if has_function_privilege('anon','public.create_action_plan(jsonb)','EXECUTE') or
      not has_function_privilege('authenticated','public.create_action_plan(jsonb)','EXECUTE') then
    raise exception 'Unexpected plan RPC privileges';
  end if;
end $$;
select 'Client table and RPC grants verified' as result;
