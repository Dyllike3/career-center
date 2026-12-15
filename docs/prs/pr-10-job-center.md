# PR draft: Job Center (#10, Partner B)

**Head → base:** `p3/10-job-center` → `p3/7-partner-b-handoff` (stacked PR; merge commit, never squash: the TDD commits must survive).
**Status:** not pushed, not opened. Nothing here has run on GitHub Actions or against a real Supabase project.

## Summary

Adds the Job Center: a signed-in user saves, lists, edits, and deletes target jobs (title,
company, URL, description) at `/jobs`, backed by `/api/jobs` and `/api/jobs/:id`. Memory
repository for dev/test, Supabase repository and migration `0010_jobs.sql` written for production
(not yet applied). Job descriptions are stored as untrusted text; nothing here calls an LLM
(requirement extraction is #11).

Local issue #10 (no GitHub Issue exists yet).
Commits: `35aa1e2` (ACs) → `c1ea09d` RED → `b9e9764` GREEN → `bfa93b7` REFACTOR → `5bfdd54` review fixes.

## Acceptance criteria

Authoritative list: `docs/issue-plan.md` (#10, AC1–AC15).

- [x] AC1–AC10 API behavior, validation, isolation (404 not 403), limits, safe errors (local tests)
- [ ] AC11 Supabase repository: **mock-tested only**, not verified against a real project
- [ ] AC12 Migration `0010_jobs.sql` and `supabase/tests/rls_jobs.sql`: **never applied or run**
- [x] AC13 `/jobs` page behavior and accessibility (component tests)
- [x] AC14 E2E: create → reload → persists; edit; delete; two users isolated
- [x] AC15 Coverage and quality gates (local)

## Test evidence (actual local results, 2026-12-13, after review fixes)

- typecheck: pass. `eslint src e2e`: clean. Prettier (100 columns) clean on files this branch adds.
- `npm run test:coverage`: 23 files, 292 tests pass; statements 88.82 %, branches 83.02 %, functions 92.67 %, lines 89.98 %.
- `npm run test:e2e`: 14 passed. `npm run build`: pass (routes `/api/jobs`, `/api/jobs/[id]`, `/jobs`).
- Secret scan: clean.
- Mutation checks M1–M4 caught by the tests; one test that could not fail was found and rewritten: `evidence/p3/tdd/issue-10-job-center/05-mutation-checks.txt`.

TDD evidence (`evidence/p3/tdd/issue-10-job-center/`): `01-red.txt` (tests failing for the intended reason, commit `c1ea09d`), `02-green.txt` (`b9e9764`; includes the honest note that the first E2E runs had failures from a cold dev server and a locator that matched Next's route announcer), `03-refactor.txt` (`bfa93b7`), `04-after-review-fixes.txt`.

## Security checklist (docs/security.md)

- [x] SA1 Identity from `getCurrentUser()` only; a `userId` in the body is ignored (tested).
- [x] SA2 Isolation tested at service and route level. RLS policies written; **not run against a real database**.
- [x] SA3 Pure validator with length limits; 128 KiB body cap; 415/413/400 tested.
- [x] SA4/SA5 N/A for model output; the description is stored and rendered as text only (a `<script>` string appears as text).
- [x] SA6 No secrets in diff (scanner clean).
- [x] SA7 Generic 500 envelope; Supabase errors expose only the Postgres code.
- [x] SA8 No new dependencies.

## Independent AI review (C.L.E.A.R., separate context)

Verbatim: `evidence/p3/reviews/issue-10-clear-review.md`. Verdict: request changes (minor), 20 findings.
Resolutions: `evidence/p3/reviews/issue-10-resolutions.md` — **18 fixed, 2 accepted, 0 deferred**.
The fixes were checked by my own re-run of the tests, not by a second independent review pass.

## For Partner A to review (their files and shared docs)

- One-line edits to Partner A's `src/app/AppHeader.tsx` (nav link) and `src/proxy.ts` (`/jobs` in private prefixes). Intentionally not reformatted.
- Shared docs changed: `docs/database-schema.md`, `docs/api-contracts.md` (marked unapplied/unverified). `src/lib/contracts.ts` is unchanged.
- `[id]` route handlers `await params` before `withUser` (accepted; `withUser` is A's shared helper and the session check still precedes any data access).

## Limitations and unverified items

- Supabase repository, migration `0010`, the 100-job trigger, and `rls_jobs.sql` have never run against a real project (needs #5).
- No GitHub Actions run of this branch.
- UI checked by component tests and Playwright E2E, not by a manual Playwright MCP session or screenshots.

## AI disclosure

- **% AI-generated (estimate):** __ % (author to fill in; Claude cannot know)
- **AI tools:** Claude Code (Sonnet 5.5) wrote the code; a separate general-purpose sub-agent reviewed it. `/implement-feature` was **not** used for this issue (Claude cannot invoke it); the RED/GREEN/REFACTOR phases were followed manually.
- **Human review by the author:** (author to fill in)

## Writer/Reviewer workflow

- [x] WRITE · [x] REVIEW (`issue-10-clear-review.md`) · [x] REVISE (resolution table)
- [ ] HUMAN REVIEW: Partner A (required; not done)

## Human review (Partner A)

(To be written by Partner A with the C.L.E.A.R. headings. Not filled in by AI.)
