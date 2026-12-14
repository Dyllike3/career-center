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
| 4 | — | Adaptive Career Interview (T6) | A | 2 | `p3/4-adaptive-interview` (worktree) | done (local; `/implement-feature T6` run 2026-12-13) |
| 5 | — | Vercel + Supabase production setup | A | 1 | — | blocked on credentials |
| 6 | — | Experiences & Projects UI (T7) | A | 2 | `p3/6-experiences-projects` (worktree) | done (local; spec `docs/tasks/T7-experiences-projects.md`) |
| 7 | — | Partner B handoff, P3 checklist, README | A | 1 | `p3/7-partner-b-handoff` | done (local) |
| 8 | — | Release readiness: `/auth/confirm`, production setup docs, security review, demo outline (T8) | A | 1 | `p3/8-release-readiness` (worktree) | done (local; spec `docs/tasks/T8-release-readiness.md`) |
| 10 | — | Job Center (target jobs CRUD) | B | 1 | B decides | open |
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

## #10–#17 Partner B issues

Partner B writes the detailed acceptance criteria for their issues (they own
them). Starting points are in `docs/partner-b-handoff.md` §6. Each must include
testable criteria and the security acceptance criteria that apply.
