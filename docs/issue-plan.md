# Issue Plan

Local planning identifiers differ from GitHub numbers. B Issues #8–#15 and draft PRs #16–#23 are published; integration draft #24 is published and CI-green. A PRs #1–#7 have current-head manual approvals from B. A's review of B remains pending. The original sprint labels below are plans, not proof of meetings or standups.

| Local # | GitHub # | Title | Owner | Sprint | Branch | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | — | Planning docs, shared contracts, Claude Code foundation | A | 1 | `p3/1-planning-contracts` | published; B human approval verified |
| 2 | — | Auth, user isolation, server-persisted Career Profile | A | 1 | `p3/2-auth-profile-db` | published; B human approval verified |
| 3 | — | AI Resume Import with human review | A | 1 | `p3/3-resume-import` (worktree) | published ( fake LLM, anthropic provider awaiting SDK approval) |
| 4 | — | Adaptive Career Interview (T6) | A | 2 | `p3/4-adaptive-interview` (worktree) | published ( `/implement-feature T6` run 2026-12-13) |
| 5 | — | Vercel + Supabase production setup | A | 1 | — | blocked on credentials |
| 6 | — | Experiences & Projects UI (T7) | A | 2 | `p3/6-experiences-projects` (worktree) | published ( spec `docs/tasks/T7-experiences-projects.md`) |
| 7 | — | Partner B handoff, P3 checklist, README | A | 1 | `p3/7-partner-b-handoff` | published; B human approval verified |
| 8 | — | Release readiness: `/auth/confirm`, production setup docs, security review, demo outline (T8) | A | 1 | `p3/8-release-readiness` (worktree) | published ( spec `docs/tasks/T8-release-readiness.md`) |
| 10 | 8 | Job Center (target jobs CRUD) | B | 1 | `p3/10-job-center` | Published; draft PR #16; human/live verification pending |
| 11 | 9 | JD requirement extraction (AI, confirmed by user) | B | 1 | `p3/11-jd-extraction` | Published; draft PR #17; human/live verification pending |
| 12 | 10 | Production Gap Analysis per target job | B | 1–2 | `p3/12-gap-analysis` | Published; draft PR #18; human/live verification pending |
| 13 | 11 | Portfolio recommendations | B | 2 | `p3/13-portfolio` | Published; draft PR #19; human/live verification pending |
| 14 | 12 | Time-budgeted Career Planner | B | 2 | `p3/14-planner` | Published; draft PR #20; human/live verification pending |
| 15 | 13 | Application Tracker | B | 2 | `p3/15-applications` | Published; draft PR #21; human/live verification pending |
| 16 | 14 | GitHub Actions CI/CD + security gates + coverage | B | 1 | `p3/16-ci-cd` | Published; draft PR #22; human/live verification pending |
| 17 | 15 | `/review-pr` skill + reviewer/security sub-agent | B | 1–2 | `p3/17-review-pr` | Published; draft PR #23; human/live verification pending |

Statuses in this table are updated as work lands; "published; B human approval verified" means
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

## #11 JD Requirement Extraction (B, TDD)

Branch `p3/11-jd-extraction` (worktree `../career-center-wt/jd-extraction`, base `p3/10-job-center`, which
this depends on). Goal: from a saved job's description, the AI **proposes** requirements; the user selects
which to keep; only selected ones are saved. `JobRequirement` and `TargetJob` in `src/lib/contracts.ts` are
**unchanged**. Migration `0011_job_requirements.sql`. No real LLM: the `anthropic` provider still fails closed.

- [x] AC1 `POST /api/jobs/:id/extract-requirements`, `POST /api/jobs/:id/requirements`, and `DELETE /api/jobs/:id/requirements/:reqId` return `401` JSON when signed out.
- [x] AC2 Extract returns `200 { data: { requirements: [{ name, importance, sourceQuote?, alreadySaved }], rejected: [{ name, reason }] } }` for the user's own job and **saves nothing** (the job's saved `requirements` are unchanged afterwards).
- [x] AC3 Extract returns `404 not_found` for a missing, non-UUID, or other user's job, and `400 validation_failed` (`fields.description`) when the job has no description.
- [x] AC4 The description is untrusted data: the prompt wraps it in `<job_description>…</job_description>`, a closing tag inside it is neutralized, and a prompt-injection fixture (a description that gives the model orders) is covered by tests.
- [x] AC5 Model output is validated, never trusted: not an object or no `requirements` array → `502 ai_invalid_output` (the raw output is never returned or logged); each item needs a name of 1–100 characters and `importance` `required` or `preferred`, otherwise it is listed in `rejected`; a name that does not appear in the description (case-insensitive, whole word) is rejected as not found; `sourceQuote` is kept only if it appears verbatim in the description (whitespace may differ; 15–300 characters) and is returned in the description's own wording, otherwise it is dropped and the requirement stays; duplicates collapse; at most 50 proposals; names already saved on the job are flagged `alreadySaved`.
- [x] AC6 If the LLM is unavailable → `503 ai_unavailable`, nothing saved.
- [x] AC7 `POST /api/jobs/:id/requirements` body `{ requirements: [{ name, importance, sourceQuote? }] }` saves **only** what is sent: 1–50 items; name 1–100; importance `required|preferred`; a `sourceQuote` must appear verbatim in the job's current description (otherwise a per-field `400`); same name (any case) already saved is skipped, never overwritten; a job may hold at most 50 requirements (`409 conflict` beyond that, nothing saved); a `userId`/`id` in the body is ignored; `415`/`413`/`400` transport rules as for jobs. Returns `200 { data: { job, added, skipped } }`.
- [x] AC8 `DELETE /api/jobs/:id/requirements/:reqId` removes one requirement of the user's own job → `200 { data: { id } }`; unknown or other user's → `404`.
- [x] AC9 Saved requirements persist and are returned in `requirements` by `GET /api/jobs` and `GET /api/jobs/:id`; editing a job keeps them; deleting a job deletes them.
- [ ] AC10 (implemented and mock-tested; **not verified against a real project**) `JobRepository` gains requirement methods in the memory and Supabase implementations; every query filters on the session user.
- [ ] AC11 (written; **never applied or run**) Migration `0011_job_requirements.sql`: table with composite FK `(target_job_id, user_id)` → `target_jobs (id, user_id)` on delete cascade, check constraints mirroring AC7, unique name per job, hard cap of 50 per job by trigger, RLS with the four `(select auth.uid()) = user_id` policies, `anon` revoked; `supabase/tests/rls_job_requirements.sql`.
- [x] AC12 LLM task `jd-extraction` is added to `JsonCompletionRequest` and answered by the fake provider deterministically; the `anthropic` provider is unchanged (fails closed); no paid call is made.
- [x] AC13 `/jobs` page: per job a "Find requirements" button (disabled with a hint when there is no description); proposals are listed **unchecked**, labelled as AI suggestions that are not saved until selected, with importance and quote; "Save selected requirements" sends only the ticked ones; saved requirements are listed with a Remove button; loading, error (401/502/503/500), and empty states; labels, status region.
- [x] AC14 E2E: add job with description → find → select one → save → reload → still there → remove; before saving, a reload shows no requirements.
- [x] AC15 Coverage for new code ≥ 80 %; overall stays ≥ 70 %; typecheck, lint, tests, E2E pass.

**Security:** SA1 (session only), SA2 (isolation tests + RLS), SA3 (validators with limits), SA4 (AI output validated and confirmed before saving), SA5 (JD wrapped as data, injection fixture), SA6, SA7. SA8: no new dependency.

Assumptions: A1 requirement names are matched against the description by whole word, so a paraphrase such as "collaboration" for "collaborate" is rejected (safe over clever). A2 the user may rename a requirement when saving; only the quote must come from the description. A3 `collapseSpace` and `findVerbatimQuote` are exported from Partner A's `src/lib/resumeImport.ts` (two `export` keywords, no behavior change) instead of copied. A4 the fake LLM calls a line "required" when it contains must/required/need/minimum/essential, else "preferred". A5 a prompt-injected sentence that the description itself contains can still be proposed (documented limitation, same as resume import); the user must tick it.

## #12 Production Gap Analysis (B, TDD)

Branch `p3/12-gap-analysis` (worktree `../career-center-wt/gap-analysis`, base `p3/11-jd-extraction`, which supplies the saved
`TargetJob.requirements`). Goal: for a saved target job, classify each saved requirement against the signed-in user's server
profile and tell them what to clarify. Computed on demand and **never stored** (decision D7), so there is no new table and no
migration. `GapAnalysisItem` / `GapAnalysisResult` in `src/lib/contracts.ts` are **unchanged**. No AI is involved.

- [x] AC1 `GET /api/jobs/:id/gap-analysis` returns `401` JSON when signed out.
- [x] AC2 `200 { data: GapAnalysisResult }`: `targetJobId`, one item per saved requirement (`requirementId`, `requirementName`, `importance`, `category`, `matchedSkillId?`, `clarification?`), `counts` per category that sum to the number of items, and `generatedAt` (ISO time).
- [x] AC3 Classification (reusing `classifyRequirement` from `src/lib/gapAnalysis.ts`): a requirement with no profile skill of the same normalized name is **`unknown`, never `confirmed-gap`**; a matched skill carries its own status; `demonstrated` without any evidence is reported as `self-reported`; `confirmed-gap` appears only when the user's profile skill has that status; matching ignores case and leading/trailing spaces (the profile's `normalizeSkillName`).
- [x] AC4 `clarification` is present for `unknown` and for `self-reported` without evidence, and absent for `demonstrated` and `confirmed-gap`.
- [x] AC5 Items are ordered required before preferred; within the same importance: `unknown`, `self-reported`, `confirmed-gap`, `demonstrated`; otherwise the saved order.
- [x] AC6 `404 not_found` for a missing, non-UUID, or other user's job; only the signed-in user's profile is read (a test proves user B's profile never affects user A's analysis and that B cannot analyze A's job).
- [x] AC7 Computed on every request: changing the profile changes the next result; nothing is written (no repository write is called).
- [x] AC8 A job with no saved requirements returns `200` with no items and zero counts.
- [x] AC9 Storage failures return the generic `500` envelope with no internals.
- [x] AC10 `/gap-analysis` gains an "Analyze a saved job" section above the existing manual quick check, which keeps working unchanged: job selector, counts, results grouped by category (Demonstrated, Self-reported, Confirmed gap, Unknown), importance shown, clarification prompts with a link to the Profile page, a plain-language note that Unknown means "not enough information, not a gap", and empty (no jobs / no requirements), loading, and error (401/404/500) states with accessible labels. The section's load errors are shown as plain text, not `role=alert`, so the existing page's single-alert tests keep their meaning.
- [x] AC11 E2E: seed a profile (demonstrated, self-reported, confirmed-gap skills), save a job with requirements, open the job's analysis and see each category and the Unknown case; change the profile and see the result change; the existing manual quick-check E2E still passes.
- [x] AC12 Coverage for new code ≥ 80 %; overall stays ≥ 70 %; typecheck, lint, tests, E2E pass.

**Security:** SA1 (session only), SA2 (isolation tests; no new tables, so no new RLS), SA3 (id validated), SA6, SA7. SA4/SA5/SA8 do not apply (no AI, no new dependency).

Assumptions: A1 the job's requirements come from #11 (user-confirmed), so an empty list is normal until the user runs extraction. A2 `counts` includes all four statuses (zero when absent). A3 The page change to Partner A's `src/app/gap-analysis/page.tsx` is a single import and one rendered component; the manual quick check is untouched.

## #10–#17 Partner B issues

Partner B writes the detailed acceptance criteria for their issues (they own
them). Starting points are in `docs/partner-b-handoff.md` §6. Each must include
testable criteria and the security acceptance criteria that apply.
