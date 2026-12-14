## Summary
Closes #4 (local issue #4, Adaptive Career Interview, T6). TDD, built in the `adaptive-interview` worktree by `/implement-feature T6` (skill V3).

`/interview` asks short template questions about skills that are `unknown`, or `self-reported` without evidence (unknown first, profile order, at most 10). Each question has four choices: I've used it (followed by exactly one request for an example), I know a little / no example yet, I don't have this skill, and Skip. Answers are stored per user as **pending proposals**. The profile changes only when the user accepts a proposal, through `ProfileService.update`. No LLM is involved.

Head → base: `p3/4-adaptive-interview` → `p3/7-partner-b-handoff` (stacked; merge with a merge commit, never squash).

## ⚠ Shared contract change (needs Partner B's review)
- `src/lib/contracts.ts`: `InterviewAnswer` gained `id`, `skillId`, `skillName`, `question`, `choice`, `createdAt`, `decidedAt?`, and there is a new `InterviewChoice` type. No other code uses these types yet.
- `docs/api-contracts.md`: the answer request gained `choice`; `GET /api/interview/answers` was added; the decision endpoint returns `{ profile, answer }`.
- Answer text limit changed from 4000 to **1000** characters (the evidence limit), decided by Partner A during the skill run.

## Acceptance criteria (docs/tasks/T6-adaptive-interview.md)
- [x] 1 nav link + sign-in required · [x] 2 questions from the user's own profile per the selection table · [x] 3 empty state links to Profile and Resume Import · [x] 4 each choice → pending proposal, profile unchanged · [x] 5 exactly one follow-up after "I've used it" · [x] 6 skip never changes a status / never confirmed-gap (dedicated tests) · [x] 7 accept via `ProfileService.update`, reject changes nothing · [x] 8 pending proposals persist across refresh · [x] 9 user isolation (route test) · [x] 10 answer validated (required for "used", ≤ 1000) → 400 · [x] 11 unit + integration + E2E
- [x] Migration `0002_interview.sql` with RLS (written; **applying it is #5, unverified**)

## Test evidence
- RED `d3b8075` (51 failed / 1 passed: the 401 test already provided by `withUser`): `evidence/p3/tdd/T6/01-red.txt`
- GREEN `ed565d5` (274 tests): `02-green.txt`
- REFACTOR `1fa582a` (284 tests): `03-refactor.txt`
- Review fixes `b52c8b0` (7 new tests failing before, 294 passing after): `04-after-review-fixes.txt`
- Final validation at `44b79fb`: typecheck ✓, lint ✓, 294 tests, coverage 88.0 % statements / 89.34 % lines, 10 E2E, build ✓: `evidence/p3/skills/T6/validation.txt`
- Playwright MCP browser check (3 screenshots): `evidence/p3/skills/T6/browser-check.md`
- Pre-existing E2E flakes surfaced during validation and fixed (test-only): `738b1c3` (dev-indicator `role="status"`), `801dff6` + `44b79fb` (wait for the profile save before navigating)

## Security checklist (docs/security.md)
- [x] SA1 user from session only; a body `userId` is ignored (tests) · [x] SA2 route-level isolation test; RLS in `0002` (+ `rls_isolation_interview.sql`, not yet run) · [x] SA3 pure validators, length limits, body limits, DB checks · [x] SA4 no LLM; proposals never `demonstrated`; `confirmed-gap` only from the user's own "I don't have this skill"; nothing saved without Accept · [ ] SA5 n/a (no documents sent to a model) · [x] SA6 no secrets · [x] SA7 generic errors; Supabase errors carry the code only; others' ids → 404 · [x] SA8 no new dependencies

## AI disclosure
- **Estimated AI contribution:** __ % (author to fill in)
- **AI tools:** Claude Code (Claude Opus 5.5), skill `/implement-feature` V3, sub-agents: 1 independent reviewer (fresh context), MCP: Playwright MCP (browser check)
- **Human review by the author:** __ (author to fill in: what you read and ran)
- **Security check:** see the checklist above and the report `evidence/p3/skills/T6/report.md`

## Writer/Reviewer workflow (docs/conventions.md)
- [x] WRITE: Claude Code session running `/implement-feature T6` for Partner A
- [x] REVIEW: independent AI review (separate context, C.L.E.A.R.): `evidence/p3/reviews/T6-ai-review.md`
- [x] REVISE: every finding fixed / accepted / deferred (table below)
- [ ] HUMAN REVIEW: by Partner B (required)

### AI review findings and resolutions
No blockers. Full text and reasons: `evidence/p3/reviews/T6-ai-review.md`.

| # | Finding | Resolution |
| --- | --- | --- |
| 1 | Shared contract change needs Partner B's sign-off | Accepted; flagged above |
| 2 | Evidence folder was untracked | Fixed (committed after a personal-data scan) |
| 3 | README test counts stale | Fixed |
| 4 | Accept not atomic (double apply / partial failure) | Fixed: dry run → claim → save → reopen on failure |
| 5 | Several pending answers per skill | Fixed (409 + partial unique index); current status on the card deferred |
| 6 | No way back from the follow-up | Fixed ("Back to the question") |
| 7 | `skipped` list mostly unused | Accepted (used by `startSession` restart) |
| 8 | No-op proposals not labelled | Deferred |
| 9 | Text stored for little/none | Fixed (dropped) |
| 10 | No overlap/duplicate tests | Fixed (deterministic overlap test, fails on old code) |
| 11 | Questions body not tested | Fixed |
| 12 | Supabase path unverified | Accepted (#5) |
| 13 | Decision route shape | Accepted |
| 14 | Integrity under concurrency | Fixed with 4/5 |

## Human review (other partner)
<!-- Partner B: post a review comment with C / L / E / A / R headings (docs/conventions.md#clear-reviews) and a verdict. -->

🤖 Generated with [Claude Code](https://claude.com/claude-code)
