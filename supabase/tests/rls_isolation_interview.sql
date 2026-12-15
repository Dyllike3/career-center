-- RLS isolation check for 0002_interview. Run in the Supabase SQL editor (as
-- the postgres role) AFTER applying 0001 and 0002, on a test project only.
-- Two fictional users; raises an exception on the first failure; everything
-- is rolled back. Status: written 2026-12-13, NOT yet run (no project; #5).

begin;

insert into auth.users (id, email)
values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'alice.rls@example.com'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'bob.rls@example.com');

-- Act as Alice: store one pending answer.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);

insert into public.interview_answers (id, question_id, skill_id, skill_name, question, choice, answer, proposed_status, proposed_evidence)
values ('eeeeeeee-0000-4000-8000-000000000005', 'skill:cccccccc-0000-4000-8000-000000000003',
        'cccccccc-0000-4000-8000-000000000003', 'Docker', 'Have you used Docker?', 'used',
        'Ran CI in Docker', 'self-reported', 'Ran CI in Docker');

do $$ begin
  if (select count(*) from public.interview_answers) <> 1 then raise exception 'FAIL: Alice should see her 1 answer'; end if;
end $$;

-- The table refuses proposals the domain forbids.
do $$ begin
  begin
    insert into public.interview_answers (question_id, skill_id, skill_name, question, choice, proposed_status)
    values ('skill:x', 'cccccccc-0000-4000-8000-000000000003', 'Docker', 'q', 'little', 'demonstrated');
    raise exception 'FAIL: demonstrated was accepted as a proposal';
  exception when check_violation then null;
  end;
  begin
    insert into public.interview_answers (question_id, skill_id, skill_name, question, choice, proposed_status)
    values ('skill:x', 'cccccccc-0000-4000-8000-000000000003', 'Docker', 'q', 'little', 'confirmed-gap');
    raise exception 'FAIL: confirmed-gap was accepted without the user choosing "none"';
  exception when check_violation then null;
  end;
end $$;

-- Act as Bob.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}', true);

do $$ begin
  if (select count(*) from public.interview_answers) <> 0 then raise exception 'FAIL: Bob can read Alice''s answers'; end if;
end $$;

-- Bob tries to decide / delete Alice's answer: RLS makes these affect 0 rows.
update public.interview_answers set decision = 'accepted', decided_at = now()
  where id = 'eeeeeeee-0000-4000-8000-000000000005';
delete from public.interview_answers where id = 'eeeeeeee-0000-4000-8000-000000000005';

-- Bob tries to insert an answer owned by Alice: must fail (with check).
do $$ begin
  begin
    insert into public.interview_answers (user_id, question_id, skill_id, skill_name, question, choice)
    values ('aaaaaaaa-0000-4000-8000-000000000001', 'skill:x', 'cccccccc-0000-4000-8000-000000000003', 'Docker', 'q', 'none');
    raise exception 'FAIL: Bob inserted an answer for Alice';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Back to Alice: her answer is intact and still pending.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$ begin
  if (select decision from public.interview_answers where id = 'eeeeeeee-0000-4000-8000-000000000005') is distinct from 'pending' then
    raise exception 'FAIL: Alice''s answer was changed by Bob';
  end if;
end $$;

-- Anonymous role sees nothing.
reset role;
set local role anon;
do $$ begin
  begin
    perform count(*) from public.interview_answers;
    raise exception 'FAIL: anon can query interview_answers';
  exception when insufficient_privilege then null;
  end;
end $$;

select 'Interview RLS isolation checks passed' as result;
rollback;
