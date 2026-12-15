## Result: T6 — Adaptive Career Interview   (branch: p3/4-adaptive-interview)

Produced by `/implement-feature T6` (skill V3), 2026-12-13. Every number below
comes from a command run in this session; raw output is in the files cited.

### Acceptance criteria

| # | Criterion | Status | Evidence |
| --- | --- | --- | --- |
| 1 | `/interview` reachable from the nav, requires sign-in | Met | Nav link `src/app/AppHeader.tsx`; page guard already in `src/proxy.ts` (`/interview` in `PRIVATE_PREFIXES`); 401 test for all four endpoints (`src/app/api/interview/interview.test.ts`); E2E + browser check navigate via the nav |
| 2 | Questions from the signed-in user's profile only, per the selection table | Met | `selectQuestions` unit tests (order, exclusions, cap 10); route test "generates questions from the signed-in user's profile only"; route test that a body `userId` is ignored |
| 3 | Helpful empty state linking to Profile and Resume Import | Met | Component test "shows a helpful empty state…" |
| 4 | Each answer creates the described proposal, `pending`; profile unchanged | Met | Route tests "an answer creates a pending proposal…", "each server-side choice creates the specified proposal…" (deep-equal profile check) |
| 5 | "I've used it" → exactly one follow-up for an example | Met | Unit "'I've used it' is followed by exactly one follow-up…"; component and E2E tests; "Back to the question" added after review |
| 6 | Skip never changes a status / never `confirmed-gap` (dedicated test) | Met | Unit "skip proposes nothing…", "a skipped skill is not asked again"; route "skip is never accepted by the server…"; component "Skip sends nothing…" |
| 7 | Accept applies via `ProfileService.update` (re-validated); reject leaves profile unchanged | Met | Route tests accept / reject / 409 / skill-removed / overlapping accepts applied once / save failure reopens the answer |
| 8 | Pending proposals persist across refresh (server-side, per user) | Met | `GET /api/interview/answers`; route test "pending answers persist…"; E2E `page.reload()`; browser check step 6 |
| 9 | User B cannot read or decide user A's answers (route-level test) | Met | Route test "isolation: user B cannot list or decide user A's answers…" (404, body `userId` ignored) |
| 10 | Answer text validated (required for choice 1, ≤ limit) → `400` | Met (limit 1000, see A1) | Unit `validateAnswerInput` tests; route test "validates answers…" |
| 11 | Unit + integration + one Playwright E2E (profile → interview → accept → profile shows evidence) | Met | `src/lib/interview.test.ts`, `src/app/api/interview/interview.test.ts`, `src/app/interview/page.test.tsx`, `src/server/db/supabaseInterview.test.ts`, `e2e/interview.spec.ts` |
| Sec | Migration `0002_interview.sql` with RLS matching `database-schema.md` | Met (written, **unapplied**) | `supabase/migrations/0002_interview.sql`, `supabase/tests/rls_isolation_interview.sql` (not run: no Supabase project; #5) |

Cross-check of limitations against the ACs: the Supabase path being
unverified affects AC8/AC9 only for the `supabase` backend. Both are proven for
the memory backend and by the mocked-client tests, and the spec says
applying the migration is #5. No AC is weakened by another limitation.

### Security criteria

| SA | Status | Evidence |
| --- | --- | --- |
| SA1 identity from session | Met | All routes use `withUser`; services take `AuthUser`; `SupabaseInterviewRepository` asserts the session user and never sends `user_id` (mocked test). Diff grep: no `userId` read from body/query/headers. |
| SA2 isolation tested | Met (memory) / written (RLS) | Route isolation test; RLS policies in `0002`; `rls_isolation_interview.sql` (unrun) |
| SA3 input validated | Met | `validateAnswerInput` / `validateDecisionInput` (pure, length limits); body limits 4 KB / 16 KB via `readJson`; DB CHECK constraints |
| SA4 AI output validated & confirmed | Met in substance (no LLM in T6) | Proposals never `demonstrated`; `confirmed-gap` only for the user's own "none" (type, `applyInterviewAnswer` re-check, DB CHECK); nothing saved without Accept |
| SA5 untrusted documents | N/A | T6 sends no document to a model |
| SA6 no secrets | Met | Diff grep for keys/secrets/`NEXT_PUBLIC_`: none; evidence scan for personal data: none |
| SA7 safe errors | Met | Generic 500 via `withErrors`; Supabase errors carry only the Postgres code (test); another user's id → 404 |
| SA8 dependencies | Met | No new packages |

### TDD commits

RED `d3b8075` · GREEN `ed565d5` · REFACTOR `1fa582a` · review fixes `b52c8b0`
(evidence: `evidence/p3/tdd/T6/01-red.txt` 51 failing / 1 passing (the 401 test, already provided by `withUser`); `02-green.txt` 274 passing; `03-refactor.txt` 284 passing; `04-after-review-fixes.txt` before: 7 failing, after: 294 passing).

### Assumptions

- **A1 (asked, user decided):** the "I've used it" example is capped at **1000** characters (the evidence limit), not 4000. The spec was updated.
- A2: Skip is handled in the browser and never sent; the API rejects `skip` with 400.
- A3: The 10-question limit counts main questions; a follow-up belongs to its question.
- A4: Skills with a pending answer are not asked again (also after a refresh). Since the review fix, there is at most one pending answer per skill (409).
- A5: Question id = `skill:<skillId>`; the server stores no questions; an answer for a skill that is no longer askable → 404.
- A6: Accept: "used"/"little" move `unknown`/`confirmed-gap` to `self-reported` and never lower a status; "used" adds the evidence; "none" sets `confirmed-gap`.
- A7: Accepting after the skill was removed → 409; the answer stays pending.
- A8: Added `GET /api/interview/answers`; the decision response is `{ profile, answer }`.
- A9: The shared `InterviewAnswer` type gained `id`, `skillId`, `skillName`, `question`, `choice`, `createdAt`, `decidedAt?` (+ `InterviewChoice`). **Shared contract: needs Partner B's review.**

### Changes

- Domain: `src/lib/interview.ts` (+ tests); `src/lib/contracts.ts` (shared).
- Server: `InterviewRepository` in `src/server/db/types.ts`, memory implementation, `src/server/db/supabaseInterview.ts` (unverified) (+ mocked tests), `src/server/db/index.ts`, `src/server/services/interviewService.ts`.
- Routes: `src/app/api/interview/questions/route.ts`, `answers/route.ts`, `answers/[id]/decision/route.ts` (+ integration tests).
- UI: `src/app/interview/page.tsx` + CSS (+ component tests); nav link; home-page card.
- DB: `supabase/migrations/0002_interview.sql`, `supabase/tests/rls_isolation_interview.sql`.
- Tests outside T6 (test-only fixes found in Phase 8): `e2e/profile.spec.ts` (status locator), `e2e/gap-analysis.spec.ts` (wait for the save), `e2e/interview.spec.ts`.
- Docs: `api-contracts.md`, `database-schema.md`, `architecture.md`, `partner-b-handoff.md`, `README.md`, T6 spec.

### Plan vs actual

| Planned (Phase 3) | Actual |
| --- | --- |
| contracts, lib, repo (memory + supabase), service, 3 routes, page, nav, E2E, migration, docs | All done as planned |
| — | Added: mocked-client tests for the Supabase repository; RLS check script for 0002; home-page card |
| — | Added after review: `reopen()` repository method, one-pending-per-skill rule + partial unique index, `cancelFollowUp` + Back button |
| — | Unplanned: two pre-existing E2E flakes surfaced under load (dev-indicator `role="status"`, aborted optimistic save); fixed test-only in `738b1c3`, `801dff6`, `44b79fb` |

### Validation (final pass, `evidence/p3/skills/T6/validation.txt`, HEAD `44b79fb`)

typecheck ✓ · lint ✓ · tests 294 passed (22 files) · coverage 88.0 % statements / 82.65 % branches / 92.5 % functions / 89.34 % lines · e2e 10 passed · build ✓ (routes `/interview`, `/api/interview/*` listed).
Earlier runs: `5fb5b6f` all passed (pre-review; file overwritten); `b52c8b0` and `738b1c3` each had one E2E failure in a pre-existing spec (kept as `validation-*-e2e-failed.txt`).

### Independent review findings and resolutions

Review (verbatim) and resolution table: `evidence/p3/reviews/T6-ai-review.md`. No blockers. Fixed: 2, 3, 4, 5 (main part), 6, 9, 10, 11, 14. Accepted: 1 (flagged for Partner B), 7, 12, 13. Deferred: 5 (current status on the card), 8.

### Browser check

`evidence/p3/skills/T6/browser-check.md` and three screenshots (Playwright MCP, memory backend, dev server stopped afterwards).

### Limitations

- The Supabase repository, migration `0002`, and its RLS script have **not** run against a real project (no credentials; #5).
- Accepting is two writes (claim, then profile save), not one transaction. A crash between them leaves the answer accepted without the profile change: the safe direction (never applied twice). A single RPC is a follow-up for #5.
- Proposal cards do not show the skill's current status (review findings 5/8, deferred).
- Questions are template-based. LLM rephrasing and job-specific questions are non-goals (Anthropic provider not approved; Partner B's F9 not available).

### Out-of-scope observations

- `npm run lint` also walks the generated `coverage/` folder after `test:coverage` (it printed coverage file names, exit 0). Consider adding `coverage/` to the ESLint ignores.
- Other E2E specs follow the same "optimistic UI then navigate" pattern; only the two that failed were changed.

### Next steps

- Partner B: human C.L.E.A.R. review of the PR, including the shared `InterviewAnswer` change.
- User: push the branch and open PR 5 (commands in the final message); later, apply `0002` and run both RLS scripts in #5.
