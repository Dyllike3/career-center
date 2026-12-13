# T6 (issue #4) — Independent AI review

- **Reviewer:** a separate general-purpose sub-agent (fresh context), started by
  the writing session in Phase 9 of `/implement-feature T6`. It was given only
  the spec path (`docs/tasks/T6-adaptive-interview.md`), the base branch
  (`p3/7-partner-b-handoff`), the instruction to review
  `git diff p3/7-partner-b-handoff...HEAD` with the C.L.E.A.R. headings, and
  read-only access. It was told not to run npm/tests (the Phase 8 validation
  run was using the worktree at the same time). It did not see the writer's
  conclusions.
- **Date:** 2026-12-13
- **Reviewed commit:** `5fb5b6f` (branch `p3/4-adaptive-interview`)
- This is an AI review. It does **not** replace Partner B's human review.
- Resolutions are in the section after the verbatim review.

## Review (verbatim)

T6 Adaptive Interview review: the domain rules, isolation, validation and safe errors are implemented correctly and tested. The accept path has two consistency gaps: accepting is not atomic, and the server allows more than one pending answer for the same skill.

**Blockers:** none.

How I reviewed: I read the code only, as instructed. I ran no npm, vitest, playwright, next or build commands, so nothing below is based on test output. Scope was `git diff p3/7-partner-b-handoff...HEAD`. I skipped the contents of the evidence test logs.

---

## C — Context

Layers are respected:
- `src/lib/interview.ts` is pure.
- The service is in `src/server/services/interviewService.ts`.
- The route handlers are thin: `withUser` → `readJson` → validate → service → `ok`/`fail`.
- Repositories follow the existing `ProfileRepository` pattern (memory + supabase, chosen in `db/index.ts`).
- `/interview` was already in the proxy's private paths on the base branch, and a nav link and a home-page card were added.

1. **Minor – shared contract change needs Partner B's sign-off.** `src/lib/contracts.ts:113-141` adds required fields (`id`, `skillId`, `skillName`, `question`, `choice`, `createdAt`) to the shared `InterviewAnswer` type, and adds `InterviewChoice`. Nothing else in `src/` uses the type today, so nothing breaks. Under the project rules a change to `contracts.ts` needs both partners' review. It is disclosed in `docs/api-contracts.md` and `docs/partner-b-handoff.md`. Fix: make sure the PR asks Partner B for this review explicitly.
2. **Minor – the spec points to evidence that is not committed.** `docs/tasks/T6-adaptive-interview.md:3-4` says "evidence in `evidence/p3/skills/T6/`", but `evidence/p3/skills/` is untracked (`git status`: `?? evidence/p3/skills/`). A reviewer checking out the branch will not find it. Fix: commit that folder deliberately (after a scan for secrets and personal data), or change the reference.
3. **Nit – stale test counts in the README.** `README.md:26` still reports "222 unit/integration… at `c465d7a`". It was not touched here and is out of date now that this branch adds tests. Refresh it once the validation run finishes.

## L — Logic

The domain rules are correct:
- Selection: `reasonFor` asks about `unknown` skills, and `self-reported` skills only when they have no evidence. `demonstrated`, `confirmed-gap`, and self-reported skills with evidence are never asked about. The sort is stable, so ties keep profile order, and the list is capped at 10.
- Missing evidence never becomes a gap. `proposalFor` returns `confirmed-gap` only for `none`, and `null` for skip.
- `Proposal.proposedStatus` and `InterviewAnswer.proposedStatus` exclude `demonstrated` at the type level, and the DB has CHECK constraints for the same rules.
- `applyInterviewAnswer` refuses `confirmed-gap` unless the stored choice is `none` (defense in depth), and `nextStatus` never lowers a status for `used`/`little`.
- Skip is never sent to the server, and the server rejects `choice: "skip"` with 400.
- Accept goes through `ProfileService.update`, which re-validates. Reject never writes to the profile.

4. **Minor – accept is not atomic, so evidence can be duplicated or an answer re-accepted.**
   - Where: `src/server/services/interviewService.ts:63-80`. `decideAnswer` checks `decision !== "pending"` on a value it just read, writes the profile, and only then claims the answer with the conditional `repo.decide`.
   - Scenario A: two accept requests for the same answer overlap (two tabs, or a retry after a slow response). Both pass the pending check and both run `profileService.update`. The `used` evidence is appended twice, under two different random ids. The second request then gets 409, but the profile has already been changed twice.
   - Scenario B (Supabase): `repo.replace` succeeds and `repo.decide` then throws (network or DB error). The user sees a 500, but the evidence is already saved and the answer is still pending. Accepting it again adds the evidence a second time.
   - Fix: claim first, then apply.
     - Run `applyInterviewAnswer` as a dry run on the loaded profile and map a failure to 409.
     - Call `repo.decide(..., "accepted")` and treat `null` as 409.
     - Then run `profileService.update`. If that fails, put the answer back to `pending`, or do the whole step in one RPC transaction once Supabase is live.
   - Also add a service-level test that accepts the same answer twice concurrently (`Promise.all`) and asserts exactly one evidence item.
5. **Minor – more than one pending answer per skill, and stale answers applied without a re-check.**
   - Where: `submitAnswer` (`interviewService.ts:35-51`) checks only that the skill is askable now. It does not check whether this skill already has a pending answer. `generateQuestions` hides such skills, but a second tab opened before the first answer, or a direct POST, can create several pending answers for one skill.
   - Accept (`applyInterviewAnswer`) does not check whether the skill is still askable.
   - Scenario: the user answers "I don't have this skill" for Docker in tab 1 and "I've used it" in tab 2, then accepts both. The order of accepts decides the result. Accepting `used` then `none` leaves Docker as `confirmed-gap` with an evidence item attached, a contradictory state that `validateSkill` does not reject.
   - Same class of problem: a pending `none` accepted after the user has meanwhile made the skill Demonstrated on the Profile page downgrades it to `confirmed-gap`. The user did click Accept on "Status: Confirmed gap", so this is not an AI-inferred gap, but the proposal card does not show the current status.
   - Fix:
     - In `submitAnswer`, reject an answer when the skill already has a pending one (409).
     - Add a partial unique index `(user_id, skill_id) where decision = 'pending'` in `0002_interview.sql`.
     - Optionally show "currently: <status>" on the proposal card, or return 409 when accepting `none` on a skill that now has evidence.
6. **Minor – no way out of the follow-up step in the UI.** `src/app/interview/page.tsx:212-231`. After "I've used it" the follow-up form only has "Save example". There is no Back or Skip. A user who clicked by mistake, or has no example to give, must either invent an example or reload the page, which loses the session's skip list. Inventing an example works against "never invent experience". Fix: add a "Back" button that clears `awaitingExample` (a pure `cancelFollowUp(session)` in `src/lib/interview.ts`, with a test), and/or a Skip button on the follow-up step.
7. **Nit – the `skipped` list is mostly unused.** `InterviewSession.skipped` (`interview.ts:46`, `134`) is filled but never read after `startSession`. The question list is fixed and the index only moves forward, so "not asked again" already holds without it. It is harmless, but either use it (for example, persist it in `sessionStorage` so skips survive a refresh) or drop it.
8. **Nit – no-op proposals.** `little` on a skill that is already `self-reported` proposes "Status: Self-reported", and accepting it changes nothing. The spec allows this. Consider "No status change" text on the card.
9. **Nit – stored text that is never shown.** `validateAnswerInput` accepts and stores `answer` text for `little`/`none`, but it is never used or displayed. The UI never sends it, so this is harmless. Either drop it server-side for those choices or document it.

## E — Evidence

The tests cover the acceptance criteria well and would fail if the behavior broke:
- **Unit:** selection, the 10-question cap, adaptivity (exactly one follow-up), the skip rules, answer→proposal mapping, "never demonstrated / confirmed-gap only for none", validators, and `applyInterviewAnswer`.
- **Route:** 401 on all four endpoints, and the selection table.
- **Route:** the profile is unchanged after each choice (deep equality); skip → 400 with nothing stored; 1001 chars → 400; not askable → 404.
- **Route:** pending answers persist and are excluded from new questions; accept and reject; double decide → 409; skill removed → 409 and the answer stays pending.
- **Route:** isolation. Bob gets the same skill ids as Alice, so a missing user scope would be caught. Bob sees an empty list, gets 404 on Alice's answer id, and a body `userId` is ignored.
- **Supabase repository:** mock-client tests. **RLS:** a SQL script, labelled as not yet run.
- **E2E:** add skill → interview → follow-up → reload → accept → the profile shows the evidence.

10. **Minor – no test for concurrent or duplicate decisions or answers** (findings 4 and 5). The 409 test only covers the sequential early-return path, not the conditional `repo.decide` path in the service.
11. **Nit – the questions route's ignored body is untested.** Nothing checks that `/api/interview/questions` ignores body content (for example a `userId`). It is clear from the code (`questions/route.ts:6-9`), but a one-line test would lock it in.
12. **Nit – the Supabase path is unverified.** It and the RLS script have only mock or not-yet-run coverage. This is correctly labelled [unverified] and moved to #5.

## A — Architecture

It reuses `withUser`, `readJson`, `ok`/`fail` and `getProfileService`, and adds no dependencies. The repository interface matches the existing style. The `skill_id` column deliberately has no foreign key: `replace_profile` re-inserts the user's skills on every save, which would otherwise delete or block answers. That is justified, and the code handles it with the 409 on accept. The memory repository returns `structuredClone`s, so callers cannot mutate stored state.

13. **Nit – the decision route bypasses the `withUser` export pattern.** `answers/[id]/decision/route.ts:5-20` builds `withUser(...)` on every request because it needs `ctx.params`. It is fine and correct; a small `withUserParams` helper would keep all routes in one shape if more dynamic routes appear.

## R — Risk

- **SA1 (identity from session):** met. The user id comes only from `withUser`. The Supabase repository asserts the session user and lets `user_id` default to `auth.uid()`.
- **SA2 (isolation):** met. There is a route-level test. The migration has four owner-only RLS policies using `(select auth.uid()) = user_id`, revokes `anon`, and has a matching SQL test (not yet run).
- **SA3 (input validation):** met. Body limits are 4 KB and 16 KB; `questionId` ≤ 100; answer ≤ 1000 after trimming, which is the same as the evidence limit and stricter than Postgres `char_length`; skip and unknown choices → 400. Malformed ids return `null` before any Postgres cast.
- **SA4 (AI output):** not applicable in substance, since there is no LLM. Proposals still need an explicit accept, and the type and CHECK constraints forbid `demonstrated` and restrict `confirmed-gap`.
- **SA7 (safe errors):** met.
  - Supabase errors carry only the Postgres error code.
  - Unexpected errors → generic 500.
  - Another user's id → 404, which does not reveal that it exists.
  - 409 messages come from domain validation and contain only the user's own data.
- No secrets or real personal data; fixtures use fictional names (Alice, Bob, Example Corp).

14. **Minor (data integrity) – a pending answer can be accepted more than once.** This is the integrity side of findings 4 and 5: under concurrency, one pending answer can change the profile twice. The blast radius is the user's own data only, so this is not a security issue. With "last write wins" (D4), a concurrent Profile-page save can also silently overwrite an accept, or the reverse. That is already an accepted trade-off.

---

## Acceptance criteria

| # | Status | Note |
| --- | --- | --- |
| 1 | Met | Nav link plus the existing proxy guard; APIs return 401. |
| 2 | Met | |
| 3 | Met | Empty state links to Profile and Resume Import. When nothing is left to ask but proposals are pending, it shows "No more questions right now" instead, which is reasonable. |
| 4 | Met | Tested at route level. |
| 5 | Met in logic and tests | No way out of the follow-up (finding 6). |
| 6 | Met | Dedicated unit and route tests. |
| 7 | Met for the normal path | Not atomic under concurrency (finding 4). |
| 8 | Met | Server-side, per user; E2E reload. |
| 9 | Met | Route-level test. |
| 10 | Met | |
| 11 | Met | Unit, integration and one E2E. |
| Security | Met | Migration written with RLS; unapplied and unverified as the spec allows. |

**No acceptance criterion is clearly unmet.** AC5 and AC7 are met for the single-request path, with the caveats in findings 4–6. Suggested before merge: fix finding 4 (claim then apply), and add the pending-uniqueness guard from finding 5 plus the follow-up Back button from finding 6. The rest can be recorded as accepted or deferred.

## Resolutions (writer session, 2026-12-13)

Fixes are in commit `b52c8b0` (`fix(interview): address independent AI review findings (#4)`).
Before/after test output: `evidence/p3/tdd/T6/04-after-review-fixes.txt`.

| # | Severity | Resolution |
| --- | --- | --- |
| 1 | Minor | **Accepted, flagged.** The shared `InterviewAnswer` change is listed under "Shared contract change" in the PR draft (`docs/prs/pr-5-adaptive-interview.md`) with an explicit request for Partner B's review. |
| 2 | Minor | **Fixed.** `evidence/p3/skills/T6/` is committed with the report (after a secrets/personal-data grep). |
| 3 | Nit | **Fixed.** README test counts refreshed from the final validation run. |
| 4 | Minor | **Fixed.** `decideAnswer` now: dry-run apply (409 if it no longer applies) → claim (`decide`, pending-only) → `ProfileService.update` → on failure `reopen` (accepted → pending). New `InterviewRepository.reopen` (memory + Supabase). Remaining limit: profile save and claim are still two writes, not one DB transaction; a crash between them leaves the answer "accepted" without the profile change (the safe direction: never applied twice). A single RPC is a follow-up for #5. |
| 5 | Minor | **Fixed (main part).** One pending answer per skill: memory repository check + partial unique index `(user_id, skill_id) where decision = 'pending'` in `0002` (23505 → `PendingAnswerExistsError` → 409). **Deferred:** showing the skill's current status on the proposal card / refusing `none` on a skill that gained evidence. The user explicitly accepts "Status: Confirmed gap", so no gap is inferred; noted as a follow-up. |
| 6 | Minor | **Fixed.** "Back to the question" on the follow-up step; pure `cancelFollowUp` with unit + component tests. |
| 7 | Nit | **Accepted as is.** `skipped` is what `startSession(questions, skipped)` uses to restart a session without the skipped questions (unit-tested); persisting it in `sessionStorage` is not required by the spec ("same session"). |
| 8 | Nit | **Deferred.** "No status change" wording needs the current status on the card; same follow-up as #5's deferred part. |
| 9 | Nit | **Fixed.** Text sent with `little`/`none` is dropped server-side (test added). |
| 10 | Minor | **Fixed.** Deterministic overlap test (the second accept runs while the first is at its claim step). It fails on the old code with 2 evidence items and passes now. |
| 11 | Nit | **Fixed.** Test: the questions endpoint ignores a body `userId`. |
| 12 | Nit | **Accepted.** Supabase path stays [unverified] until #5 (RLS scripts written, not run). |
| 13 | Nit | **Accepted as is.** One dynamic route; a `withUserParams` helper is not worth it yet (no unrelated refactors). |
| 14 | Minor | **Fixed** with #4 and #5. Last-write-wins between a Profile-page save and an accept stays the existing D4 trade-off. |
