## Summary
Closes #6 (local issue #6, Experiences & Projects, F4, task T7). TDD, built by hand in the `experiences-projects` worktree by Claude Code in Partner A's session. This was not an `/implement-feature` run, because that skill is user-invoked only.

`/experience` lets a signed-in user add, edit and delete work experience and projects. These are stored on the server per user, in the existing `experiences` / `projects` tables from `0001_profile`. A project can link to skills that already exist in the user's profile. **Linking is context only:** it never changes a skill's status or adds evidence (tests + browser check).

Head → base: `p3/6-experiences-projects` → `p3/4-adaptive-interview` (stacked; merge with a merge commit, never squash).

## Shared contracts
- `src/lib/contracts.ts`: **unchanged** (`Experience` and `Project` are used as defined).
- New endpoints: `/api/experiences`, `/api/experiences/[id]`, `/api/projects`, `/api/projects/[id]`, documented in `docs/api-contracts.md`.
- For Partner B's Portfolio recommendations (F10): read projects server-side with `projectService.list(user)`. `Project.skillNames` can contain names no longer in the profile (review L1). Match them with `normalizeSkillName` and ignore misses.

## Acceptance criteria (docs/tasks/T7-experiences-projects.md)
- [x] 1 nav link + sign-in required (proxy + 401 on all 8 handlers)
- [x] 2 experience CRUD with validation
- [x] 3 project CRUD; http(s) links; skill links must exist in the profile
- [x] 4 linking never changes a skill (route tests for create and update, E2E, browser check)
- [x] 5 stored on the server, survives refresh
- [x] 6 isolation: another user's id → 404
- [x] 7 400 `validation_failed` with field messages; max 100 per resource (soft limit, documented)
- [x] 8 unit + integration + component + E2E tests

## Test evidence
- RED `30ee12d` (29 failed / 1 passed): `evidence/p3/tdd/T7/01-red.txt`
- GREEN `b9ce718` (325 tests): `02-green.txt`
- Third commit `a18a259` (330 tests): `03-refactor.txt`. **This commit added tests only** (Supabase repository paths, E2E). No production code was refactored. Review E4 asked for this to be stated plainly.
- Review fixes `bdce511` (3 new tests failing before, 338 passing after): `04-after-review-fixes.txt`
- Validation at `bdce511`: typecheck ✓, lint ✓, 338 tests, coverage 89.0 % statements / 90.73 % lines, 11 E2E, build ✓. See `05-validation.txt`.
- Playwright MCP browser check (1 screenshot): `evidence/p3/tdd/T7/browser-check.md`

## Security checklist (docs/security.md)
- [x] SA1: user from session only; `id` / `userId` in the body are ignored (test)
- [x] SA2: route-level isolation test for both resources. RLS for both tables is already in `0001_profile` (not yet run against a real project, #5).
- [x] SA3: pure validators with length limits, 32 KB body limit, DB CHECK constraints
- [ ] SA4: n/a (no AI)
- [ ] SA5: n/a (no documents)
- [x] SA6: no secrets
- [x] SA7: generic errors; Supabase errors carry the code only; others' ids → 404
- [x] SA8: no new dependencies

## AI disclosure
- **Estimated AI contribution:** __ % (author to fill in)
- **AI tools:** Claude Code (Claude Opus 5.5). Sub-agents: 1 independent reviewer (fresh context). MCP: Playwright MCP (browser check).
- **Human review by the author:** __ (author to fill in: what you read and ran)

## Writer/Reviewer workflow (docs/conventions.md)
- [x] WRITE: Claude Code session for Partner A
- [x] REVIEW: independent AI review (separate context, C.L.E.A.R.): `evidence/p3/reviews/T7-ai-review.md`
- [x] REVISE: every finding fixed or accepted (table below)
- [ ] HUMAN REVIEW: by Partner B (required)

### AI review findings and resolutions
No blockers. Full text and reasons: `evidence/p3/reviews/T7-ai-review.md`.

| # | Finding | Resolution |
| --- | --- | --- |
| L1 | Stale skill links block unrelated edits | Fixed: stored links are kept, only new links are checked; documented for Partner B |
| L2 | 100-item cap can race | Accepted; documented as a soft limit |
| L3 | Failed profile load looked like "no skills" | Fixed (message + test) |
| L4 | Id case differs by backend | Accepted |
| L5 | `ctx.params` awaited outside the wrapper | Fixed |
| E1 | Project cap untested | Fixed |
| E2 | Missing component tests | Fixed |
| E3 | Profile-unchanged check only on create | Fixed |
| E4 | Third TDD commit is not a refactor | Accepted; stated above, history not rewritten |
| A1 | DB rows cast, not validated | Accepted (same as the existing repositories) |

## Human review (other partner)
<!-- Partner B: post a review comment with C / L / E / A / R headings (docs/conventions.md#clear-reviews) and a verdict. -->

🤖 Generated with [Claude Code](https://claude.com/claude-code)
