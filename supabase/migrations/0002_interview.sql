-- 0002_interview — Partner A — Adaptive Career Interview answers (T6, issue #4).
-- Status: written 2026-12-13, NOT yet applied to a real Supabase project
-- (applying it is part of #5). Conventions: docs/database-schema.md.
--
-- skill_id has no foreign key on purpose: replace_profile() deletes and
-- re-inserts the user's skills on every save, which would cascade-delete or
-- block answers. The app checks the skill still exists when an answer is
-- accepted (409 otherwise).

create table public.interview_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id text not null check (char_length(question_id) between 1 and 100),
  skill_id uuid not null,
  skill_name text not null check (char_length(btrim(skill_name)) between 1 and 100),
  question text not null check (char_length(question) between 1 and 500),
  choice text not null check (choice in ('used', 'little', 'none')),
  -- Same limit as evidence text, so an accepted example always fits.
  answer text not null default '' check (char_length(answer) <= 1000),
  -- Never 'demonstrated'; 'confirmed-gap' only for the user's explicit "none".
  proposed_status text check (
    proposed_status is null
    or (proposed_status in ('self-reported', 'unknown') and choice <> 'none')
    or (proposed_status = 'confirmed-gap' and choice = 'none')
  ),
  proposed_evidence text check (
    proposed_evidence is null
    or (choice = 'used' and char_length(btrim(proposed_evidence)) between 1 and 1000)
  ),
  decision text not null default 'pending' check (decision in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  check ((decision = 'pending') = (decided_at is null))
);
create index interview_answers_user_id_idx on public.interview_answers (user_id);
create index interview_answers_user_pending_idx on public.interview_answers (user_id, created_at)
  where decision = 'pending';
-- At most one pending answer per skill (two tabs / direct POSTs cannot create
-- contradictory proposals for the same skill).
create unique index interview_answers_one_pending_per_skill on public.interview_answers (user_id, skill_id)
  where decision = 'pending';

-- ---------------------------------------------------------------------------
-- Row level security: owner-only access (same pattern as 0001_profile)
-- ---------------------------------------------------------------------------
alter table public.interview_answers enable row level security;
revoke all on table public.interview_answers from anon, authenticated;
grant select, insert, update, delete on table public.interview_answers to authenticated;

create policy interview_answers_select_own on public.interview_answers
  for select to authenticated using ((select auth.uid()) = user_id);
create policy interview_answers_insert_own on public.interview_answers
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy interview_answers_update_own on public.interview_answers
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy interview_answers_delete_own on public.interview_answers
  for delete to authenticated using ((select auth.uid()) = user_id);
