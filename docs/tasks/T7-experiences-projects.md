# T7 — Experiences & Projects (issue #6, F4)

**Status:** Implemented 2026-12-13 by Claude Code (Partner A session) under the
user's autonomous-completion approval. Not a `/implement-feature` skill run
(that skill is user-invoked only); the same TDD steps were followed by hand.
Branch `p3/6-experiences-projects` (worktree `../career-center-wt/experiences-projects`),
stacked on `p3/4-adaptive-interview`. Partner A, TDD, priority P1.

## Goal

Let the user record the work experience and projects that back their skills.
The `experiences` and `projects` tables already exist in `0001_profile`; this
adds validation, server persistence, an API, and a page. Projects are what
Partner B's Portfolio recommendations (F10) will prefer to improve, so the
shared `Experience` / `Project` types in `contracts.ts` are used **unchanged**.

Domain rule: linking a project to a skill records context only. It never
changes the skill's status or adds evidence; the user still adds evidence and
chooses Demonstrated on the Profile page.

## Acceptance criteria

1. `/experience` ("Experience & Projects") is reachable from the nav and requires sign-in (pages redirect, APIs return `401`).
2. The user can add, edit, and delete experiences: title and organization required (1–200 chars), optional start and end dates (`YYYY-MM-DD`; empty end = current; end ≥ start), optional description (≤ 4000 chars).
3. The user can add, edit, and delete projects: name required (1–200), optional description (≤ 4000), optional `http(s)` URL (≤ 2000), and links to skills chosen from the user's own profile (≤ 50, each must exist in the profile).
4. Linking a project to skills never changes any skill's status or evidence (test).
5. Data is stored on the server per user and survives a refresh.
6. Isolation: user B cannot read, update, or delete user A's experiences or projects (route test; another user's id → `404`).
7. Invalid input → `400 validation_failed` with per-field messages; at most 100 experiences and 100 projects per user.
8. Tests: unit (validators), integration (routes, 401, isolation), component (page), one Playwright E2E (add experience + project → refresh → still there).

**Security:** SA1, SA2, SA3, SA6, SA7, SA8. RLS for both tables already exists in `0001_profile` (unverified until #5).

## API

| Method | Path | Body → Data |
| --- | --- | --- |
| `GET` | `/api/experiences` | → `{ experiences: Experience[] }` |
| `POST` | `/api/experiences` | `ExperienceInput` → `Experience` (server assigns `id`) |
| `PUT` | `/api/experiences/:id` | `ExperienceInput` → `Experience` · `404` |
| `DELETE` | `/api/experiences/:id` | → `{ id }` · `404` |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/projects`, `/api/projects/:id` | same shape with `ProjectInput` / `Project` |

## Non-goals

- Parsing experiences/projects out of a resume (would extend the AI import).
- Inferring skill statuses from projects (forbidden by the domain rule above).
- Portfolio recommendations (Partner B, F10).
