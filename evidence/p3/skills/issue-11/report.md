## Result: #11 — JD Requirement Extraction   (branch: p3/11-jd-extraction, base p3/10-job-center)

AI proposes requirements from a saved job description; the user selects which to keep; only the selected ones are saved.
Memory backend and fake LLM only. The `anthropic` provider still fails closed. Nothing pushed.

### Acceptance criteria (docs/issue-plan.md, #11)
| # | Criterion | Status | Evidence |
| --- | --- | --- | --- |
| AC1 | 401 on all three routes signed out | Met | `requirements.test.ts` |
| AC2 | Extract returns proposals, saves nothing | Met | route test + service test + browser check |
| AC3 | 404 for missing/non-UUID/other user's job; 400 `fields.description` without description | Met | route + service tests |
| AC4 | Description wrapped as data, closing tags neutralized, injection fixtures | Met | `jobRequirements.test.ts`, hostile-model route test, mutation M3 |
| AC5 | Output validation (shape, importance, name must be in JD, verbatim quotes, duplicates, cap, alreadySaved) | Met | `jobRequirements.test.ts` (incl. Java vs JavaScript), mutation M1 |
| AC6 | 503 when LLM unavailable, nothing saved | Met | route test |
| AC7 | Save only selected; limits; quote re-check; 409 at 50; transport rules | Met | route + service + domain tests |
| AC8 | DELETE one requirement; 404 otherwise | Met | route + service tests |
| AC9 | Persist, survive job edit, returned by GET | Met (memory backend) | route + service tests, E2E |
| AC10 | Repository memory + Supabase | **Partially**: memory verified; Supabase mock-tested only | `supabase.test.ts` |
| AC11 | Migration 0011 + RLS script | **Not verified**: written, never applied or run | `supabase/migrations/0011…`, `rls_job_requirements.sql` |
| AC12 | `jd-extraction` task, fake answers, anthropic unchanged | Met | `llm.test.ts` |
| AC13 | `/jobs` UI | Met | 16 component tests, E2E, browser check |
| AC14 | E2E flow | Met | `e2e/jobs.spec.ts` (nothing saved before confirm; reload; remove) |
| AC15 | Coverage and gates | Met for lines/statements (new files ≥ 91 %, overall 91.3 % lines). Branch coverage of `useRequirements.ts` is 76 %, under the 80 % target. | `validation.txt` |

### Security criteria
| SA | Status | Evidence |
| --- | --- | --- |
| SA1 | Met | `withUser` on all routes; body ids ignored (tests) |
| SA2 | Met in memory/mock tests; **RLS not verified** | isolation tests; `rls_job_requirements.sql` never run |
| SA3 | Met | validators with limits; 415/413/400 tests |
| SA4 | Met | unticked proposals, explicit save, server re-validation, hostile-model test, mutation checks |
| SA5 | Met, with a documented limitation | data block + neutralizer + fixtures; a planted sentence that is itself in the description can still be proposed (A5), user must tick it |
| SA6 | Met | scan of 41 changed files clean |
| SA7 | Met | 502/503 tests assert no raw output/key echoed |
| SA8 | Met | no new dependency |

### TDD commits
RED `6f0534a` · GREEN `adb195c` · REFACTOR `26ba6ab` (plus `002b2b7` ACs, `c1fe884` docs, `9ded9f2` review fixes)

### Assumptions
A1–A5 in `docs/issue-plan.md` (whole-word name match; user may rename on save; two `export` keywords in A's `resumeImport.ts`; fake importance rule; injected-sentence limitation).

### Changes
New: `src/lib/jobRequirements.ts`, `src/server/services/jobRequirementService.ts`, three route files, `RequirementsPanel.tsx`, `useRequirements.ts`, migration 0011, RLS script. Modified: repository interface/memory/supabase, fake LLM and task type (A's files), `jobsApi` test helper, `page.tsx`/`useJobs.ts`, docs.
Edits to Partner A's files: `resumeImport.ts` (2 `export` keywords), `server/llm/index.ts` and `fake.ts` (new task), `llm.test.ts` (new block), `e2e/profile.spec.ts` (one locator).

### Plan vs actual
As planned, plus: `useJobs.replaceJob`, a hook/panel split, and a one-line fix to A's `profile.spec.ts` that was not planned (see limitations).

### Validation (final pass, commit 9ded9f2) — `validation.txt`
typecheck pass · eslint src e2e clean · 380 tests / 26 files pass · coverage 90.02 % stmts, 83.87 % branches, 94.02 % funcs, 91.32 % lines · build pass (new routes listed) · E2E 15/15 twice · secret scan 41 files clean.

### Independent review findings and resolutions
Two blind sub-agents (pr-reviewer, security-reviewer; /review-pr V3 definitions): 17 findings, **10 fixed, 4 accepted, 3 deferred**. Two surviving mutations were reproduced by me before fixing. Verbatim: `evidence/p3/reviews/issue-11-pr-reviewer.md`, `issue-11-security-reviewer.md`; table: `issue-11-resolutions.md`. The fixes were not re-reviewed by a second independent pass.

### Limitations
- Supabase repository, migration 0011 and the RLS script never ran against a real project.
- No GitHub Actions run. No real LLM: the extraction quality of a real model is untested.
- No rate limit on the AI route (deferred, `docs/security.md`).
- E2E flake: Partner A's `profile.spec.ts` failed in about half of full runs once my spec was added (Next dev "Compiling..." indicator also has `role=status`); fixed with a one-line locator change, after which 8 of 9 runs passed, then 2 of 2 in final validation. One earlier post-fix failure was not diagnosed. Not claimed fully fixed.
- Saved quotes are not re-checked after the description is edited (accepted, documented).
- `/implement-feature` was invoked by the user (`/implement-feature #11`); the independent review used the `/review-pr` V3 agent definitions via sub-agents, not the `/review-pr` skill itself.

### Next steps
Give the user the push/PR commands (below); #12 Production Gap Analysis builds on `TargetJob.requirements`.
