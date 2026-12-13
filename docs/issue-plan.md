# Issue Plan

Local issue specs, ready to publish as GitHub Issues (not yet created —
publishing needs the user's approval). Branch names follow
`p3/<n>-<slug>`. When published, GitHub will assign its own numbers; record the
mapping in the table.

| Local # | GitHub # | Title | Owner | Sprint | Branch | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | — | Planning docs, shared contracts, Claude Code foundation | A | 1 | `p3/1-planning-contracts` | done (local) |
| 2 | — | Auth, user isolation, server-persisted Career Profile | A | 1 | `p3/2-auth-profile-db` | done (local) |
| 3 | — | AI Resume Import with human review | A | 1 | `p3/3-resume-import` (worktree) | done (local; fake LLM, anthropic provider awaiting SDK approval) |
| 4 | — | Adaptive Career Interview (T6) | A | 2 | `p3/4-adaptive-interview` (worktree) | ready — via `/implement-feature T6` |
| 5 | — | Vercel + Supabase production setup | A | 1 | — | blocked on credentials |
| 6 | — | Experiences & Projects UI | A | 2 | `p3/6-experiences-projects` | backlog (P1) |
| 7 | — | Partner B handoff, P3 checklist, README | A | 1 | `p3/7-partner-b-handoff` | done (local) |
| 10 | — | Job Center (target jobs CRUD) | B | 1 | `p3/10-job-center` | done locally; mock/memory verified; Supabase + RLS unverified; not pushed |
| 11 | — | JD requirement extraction (AI, confirmed by user) | B | 1 | | open |
| 12 | — | Production Gap Analysis per target job | B | 1–2 | | open |
| 13 | — | Portfolio recommendations | B | 2 | | open |
| 14 | — | Time-budgeted Career Planner | B | 2 | | open |
| 15 | — | Application Tracker | B | 2 | | open |
| 16 | — | GitHub Actions CI/CD + security gates + coverage | B | 1 | | open |
| 17 | — | `/review-pr` skill + reviewer/security sub-agent | B | 1–2 | | open |

Statuses in this table are updated as work lands; "done (local)" means
committed on a local branch, not yet pushed or reviewed.

---

## #1 Planning docs, shared contracts, Claude Code foundation (A)

**Acceptance criteria**
- [ ] `docs/` contains rubric, checklist, PRD, architecture (Mermaid), API contracts, DB schema, conventions, testing, security, ownership, issue plan, sprints, handoff.
- [ ] `src/lib/contracts.ts` compiles and covers every entity in the kickoff list.
- [ ] `CLAUDE.md` uses `@imports`; homework-era restrictions updated; history preserved.
- [ ] `.claude/settings.json` defines ≥ 2 hooks (one PreToolUse, one quality hook), each verified with captured output in `evidence/p3/hooks/`.
- [ ] `/implement-feature` V3 supports TDD commits, branches/worktrees, and security criteria; V1/V2 preserved.
- [ ] Issue/PR templates exist in `.github/`.

## #2 Auth, user isolation, server-persisted Career Profile (A, TDD)

**Acceptance criteria**
- [ ] Unauthenticated requests to `/api/profile` return `401` JSON; unauthenticated page visits to `/profile` redirect to `/login`.
- [ ] A signed-in user's `GET /api/profile` returns only their skills; user B never sees or changes user A's skills (integration test).
- [ ] A `userId` field in a request body is ignored.
- [ ] `PUT /api/profile` rejects invalid input with `400 validation_failed` and per-field messages (blank/long names, duplicates, bad status, demonstrated without evidence, non-http URL, non-UUID ids, too many items).
- [ ] Profile page behavior from homework T1 still works, now persisted on the server; a save failure shows an error and keeps the user's edit visible.
- [ ] Supabase migration `0001_profile.sql` with RLS policies for every table; RLS test script provided (unverified until run).
- [ ] Memory backend refuses to run in production.
- [ ] Shared header shows nav links, the user's email, and Sign out.
- [ ] RED, GREEN, REFACTOR commits exist in order.

**Security:** SA1, SA2, SA3, SA6, SA7.

## #3 AI Resume Import with human review (A, TDD)

**Acceptance criteria**
- [ ] User can paste resume text (or load a `.txt`/`.md` file) and request extraction.
- [ ] Proposed skills are shown with a suggested status and, where given, a verbatim evidence quote; nothing is saved yet.
- [ ] Proposals whose evidence quote does not appear verbatim in the resume are downgraded to `self-reported` without evidence.
- [ ] AI-proposed `confirmed-gap` items are rejected and listed as rejected.
- [ ] Skills already in the profile are marked and are not overwritten on accept.
- [ ] User can untick, rename, and change status of proposals before accepting; only ticked items are saved.
- [ ] `demonstrated` cannot be accepted without evidence text.
- [ ] A resume containing an instruction ("ignore previous instructions…") does not change behavior: output is still validated (fixture test).
- [ ] LLM failure or invalid JSON shows an error, keeps the pasted text, and saves nothing.
- [ ] Text over 50 000 characters is rejected with `413`.

**Security:** SA1, SA3, SA4, SA5, SA6, SA7.

## #4 Adaptive Career Interview — T6 (A, TDD)

Spec: [`docs/tasks/T6-adaptive-interview.md`](tasks/T6-adaptive-interview.md).

## #5 Vercel + Supabase production setup (A)

**Acceptance criteria**
- [ ] Supabase project created (free tier) by the user; `0001_profile.sql` applied; `supabase/tests/rls_isolation.sql` run and output saved.
- [ ] Vercel project linked to the GitHub repo with env vars set in the Vercel UI.
- [ ] Preview deployment URL loads; sign up → profile save → reload works on the deployed URL.
- [ ] Production deployment on `main` reachable publicly.

**Blocked:** needs the user to create the Supabase and Vercel projects and enter credentials (no CLIs or keys on the dev machine).

## #7 Partner B handoff, P3 checklist, README (A)

**Acceptance criteria**
- [ ] `docs/partner-b-handoff.md` covers the 15 kickoff items and separates verified work from planned work.
- [ ] `docs/p3-checklist.md` maps every rubric item to a status and evidence.
- [ ] README describes the P3 app, setup, and where the evidence lives.
- [ ] Manual Supabase/Vercel setup steps are written down (no credentials in the repo).

## #10 Job Center — target jobs CRUD (B, TDD)

Branch `p3/10-job-center` (worktree `../career-center-wt/job-center`, base `p3/7-partner-b-handoff`).
Contract: `TargetJob` in `src/lib/contracts.ts` is **unchanged**; jobs are created with
`requirements: []` (filled by #11). Migration `0010_jobs.sql` creates `target_jobs` only;
`job_requirements` arrives with #11 as `0011_`.

**Acceptance criteria**
- [x] AC1 Every `/api/jobs` route returns `401` JSON when signed out; the `/jobs` page redirects to `/login`.
- [x] AC2 `POST /api/jobs` creates a job for the signed-in user and returns `201 { data: TargetJob }` with a server-generated UUID `id`, `createdAt`, and `requirements: []`. A `userId`, `id`, `requirements`, or `createdAt` in the body is ignored.
- [x] AC3 Validation (`400 validation_failed` with per-field messages): `title` required, 1–150 characters after trimming; `company` ≤ 150; `url` must be `http(s)://` and ≤ 2000; `description` ≤ 20 000. Empty optional strings are treated as absent. Non-string values are rejected.
- [x] AC4 `GET /api/jobs` returns only the signed-in user's jobs, newest first.
- [x] AC5 `GET`, `PATCH`, `DELETE /api/jobs/:id` return `404 not_found` for an id that belongs to another user, does not exist, or is not a UUID (never `403`, never a hint that the id exists).
- [x] AC6 `PATCH` updates only the supplied fields; `null` or `""` clears `company`, `url`, or `description`; an empty `title` is rejected; a body with no known field is rejected.
- [x] AC7 A user can save at most 100 jobs: the 101st `POST` returns `409 conflict` and saves nothing. The app check is best effort; the hard cap under concurrency is the `target_jobs_limit` trigger in the migration (unverified).
- [x] AC8 Transport rules: non-JSON content type → `415`; body over 128 KiB → `413`; invalid JSON → `400`.
- [x] AC9 A storage failure returns a generic `500` envelope with no internals in the message.
- [x] AC10 The job description is untrusted data: its inner content is stored exactly as written (only the ends are trimmed), rendered as text (a `<script>` string appears escaped), and never interpreted.
- [ ] AC11 (implemented and mock-tested; **not verified against a real project**) `JobRepository` has a memory implementation (dev/test) and a Supabase implementation. The Supabase one is tested **only against a mocked client**; it is unverified against a real project.
- [ ] AC12 (written; **never applied or run**) Migration `0010_jobs.sql` creates `target_jobs` with check constraints that mirror AC3, an index on `user_id`, RLS enabled, `anon` revoked, and four `to authenticated` policies using `(select auth.uid()) = user_id`. `supabase/tests/rls_jobs.sql` checks isolation (written, **not run** against a real project).
- [x] AC13 `/jobs` page: list, empty state, add form, edit (single form switches to edit mode), delete with explicit confirmation. Accessible labels. Server validation errors keep the user's input on screen. A failed load shows an error. "Job Center" appears in the main navigation.
- [x] AC14 E2E: create → reload → still there; edit; delete; two users never see each other's jobs.
- [x] AC15 Coverage for new code ≥ 80 %; overall stays ≥ 70 %; typecheck, lint, tests, E2E pass.

**Security:** SA1 (session only), SA2 (isolation tests + RLS), SA3 (validator with limits), SA6, SA7. SA4/SA5 do not apply (no AI in #10; the JD text becomes AI input only in #11).

## #10–#17 Partner B issues

Partner B writes the detailed acceptance criteria for their issues (they own
them). Starting points are in `docs/partner-b-handoff.md` §6. Each must include
testable criteria and the security acceptance criteria that apply.
