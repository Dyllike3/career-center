# Product Requirements — Career Center (P3)

## Problem

Resume analyzers treat a resume as a complete record of a person's abilities.
It is not: practice (e.g. LeetCode), coursework, side projects, and on-the-job
skills are often missing from it. Advice built on that assumption confuses
"not written down" with "cannot do".

## Users

One user type: a student or job seeker planning their next role. (No admin
role; see rubric question Q1.) Each user's data is private to them.

## Product principle

**Missing evidence does not imply missing ability.** Every skill has one of
four statuses:

| Status | Meaning | Who can set it |
| --- | --- | --- |
| `demonstrated` | Backed by at least one evidence item | User; AI may *propose* only with a verbatim quote from the user's document |
| `self-reported` | User says they have it; no evidence yet | User; AI may propose |
| `confirmed-gap` | User explicitly confirmed they lack it | **Only the user**, explicitly. Never inferred, never proposed by AI from absence |
| `unknown` | Not assessed | Default for anything absent |

## Workflow

Career Profile → Target Job → Gap Analysis → Adaptive Interview → Portfolio
Recommendations → Time-Budgeted Action Plan → Progress Tracking.

## Feature requirements

Priority: **P0** must ship for a coherent workflow · **P1** should ship ·
**P2** only if time remains. Owner A = Partner A, B = Partner B.

| ID | Feature | Owner | Pri | Requirements (summary; testable criteria in `issue-plan.md`) |
| --- | --- | --- | --- | --- |
| F1 | Auth & isolation | A | P0 | Email/password sign up, sign in, sign out. Every page except `/`, `/login`, `/signup` requires a session. All data scoped to the signed-in user on the server and by RLS. |
| F2 | App shell | A | P0 | Shared header with navigation to all built feature areas and the signed-in user's email + sign out. |
| F3 | Career Profile & Evidence | A | P0 | Homework T1 behavior (add/edit/remove skills, four statuses, evidence, demonstrated-needs-evidence) persisted per user on the server. |
| F4 | Experiences & Projects | A | P1 | Record experiences and projects in the profile (schema built; UI P1). |
| F5 | AI Resume Import | A | P0 | Paste resume text or load a `.txt`/`.md` file → AI proposes skills with suggested statuses and verbatim evidence quotes → user reviews, edits, selects → only selected items are saved. Never overwrites existing skills. |
| F6 | Adaptive Career Interview | A | P0 | Asks targeted questions about `unknown` and unproven skills (from the profile and, when available, a target job's gap analysis); answers become *proposed* status/evidence changes the user accepts or rejects. |
| F7 | Job Center | B | P0 | Create/edit/delete target jobs with title, company, URL, JD text. |
| F8 | JD requirement extraction | B | P0 | AI proposes requirements from the JD; user confirms before saving. |
| F9 | Production Gap Analysis | B | P0 | Per target job, classify each requirement against the profile (homework T2 logic) with clarification prompts; feeds F6. |
| F10 | Portfolio recommendations | B | P1 | Prefer improving existing projects over new ones; grounded in gaps. |
| F11 | Career Planner | B | P1 | Turn recommendations into a plan that fits stated hours/week. |
| F12 | Application Tracker | B | P1 | Track applications by stage. |

## Non-functional requirements

- **Security:** see `security.md`. No client-trusted user ids; API keys
  server-only; AI output validated; untrusted documents never treated as
  instructions.
- **Resilience:** AI failures return a clear error and never lose the user's
  input or profile.
- **Privacy:** tests, fixtures, screenshots, and demos use fictional data only.
- **Accessibility:** labeled controls, headings, real buttons (also required
  for Testing Library and Playwright MCP).
- **Quality:** ≥ 70 % coverage (target 80 %); lint/typecheck clean.

## Out of scope

LinkedIn sync, job scraping, automatic applications, multi-agent coaching,
mathematical optimization, PCC integration, admin features, PDF/DOCX parsing
(F5 takes plain text in P3; recorded as a scope reduction — the original
proposal said "resume import" without a file format).

## Scope risks

| Risk | Mitigation |
| --- | --- |
| No Supabase/Vercel credentials yet | In-memory backend + fake LLM keep development and tests moving; live verification listed as blocker. |
| F10–F12 depend on Partner B's availability | Contracts are fixed now; P1 items can be cut in Sprint 2 with the user's agreement, never silently. |
| LLM cost | Fake provider by default; real calls only after the user approves a key and budget. |
