# Sprint 1 — Planning (provisional)

**Dates:** Sat 2026-12-12 → Sun 2026-12-13
**Status:** provisional — drafted by Partner A on 2026-12-12; Partner B has
not yet confirmed (see "Needs Partner B").

## Sprint goal

A signed-in user can keep a server-persisted Career Profile, import skills from
a resume with review, and (once Partner B joins) create a target job and see a
gap analysis — with the Claude Code and CI foundations in place.

## Committed items

| Issue | Owner | Item |
| --- | --- | --- |
| #1 | A | Planning docs, contracts, CLAUDE.md modules, hooks, skill V3 |
| #2 | A | Auth, isolation, server-persisted profile (TDD) |
| #3 | A | AI Resume Import (TDD, worktree) |
| #5 | A | Vercel + Supabase setup (blocked on credentials) |
| #10, #11 | B | Job Center, JD extraction |
| #12 | B | Production Gap Analysis (may spill to Sprint 2) |
| #16 | B | GitHub Actions CI/CD + security gates |
| #17 | B | `/review-pr` skill + reviewer sub-agent (start) |

## Needs Partner B

- Confirm B items and dates; pick the B feature that gets TDD evidence.
- Confirm table/endpoint proposals in `database-schema.md` / `api-contracts.md`.
- Agree on standup location (this folder's `standups.md` is the default).

## Risks

- No Supabase/Vercel credentials yet → Issue #5 blocked; development uses the memory backend.
- Partner B start time unknown → B items may move to Sprint 2.

## Partner A — scope reconciliation (added 2026-12-15 PT)

The original planning text above is preserved. This is a retrospective reconciliation of A's assigned work against the provisional dates, not evidence of a new or backdated joint planning meeting. AI-assisted summary prepared at Partner A's request; B's own confirmation remains separate. The numbers in the original table are local task IDs, not always GitHub issue numbers.

| A work item | Recorded result |
| --- | --- |
| Shared planning, contracts, Claude Code foundation | [PR #1](https://github.com/Dyllike3/career-center/pull/1); modular instructions, hooks and V3 skill delivered. |
| Auth/profile and isolation | [PR #2](https://github.com/Dyllike3/career-center/pull/2); TDD implementation and local isolation tests delivered; live backend work initially blocked. |
| Resume Import | [PR #3](https://github.com/Dyllike3/career-center/pull/3); TDD, worktree, user confirmation and Playwright MCP evidence delivered with deterministic fake provider. |
| Handoff and readiness | [PR #4](https://github.com/Dyllike3/career-center/pull/4) and [PR #5](https://github.com/Dyllike3/career-center/pull/5); documented setup, handoff and callback work; actual live configuration carried into Sprint 2. |
| Work advanced from Sprint 2 | [PR #6](https://github.com/Dyllike3/career-center/pull/6) and [PR #7](https://github.com/Dyllike3/career-center/pull/7) were published Dec 13 PT; retain original planned allocation, record early implementation separately. |

**Carryover:** integrated A/B validation, peer review, live Supabase/Vercel and AI-provider decisions, and evidence/delivery preparation. A's six reconstructed progress notes are in the two standup files; they do not establish contemporaneous standups. Partner B confirms their own plan, outcomes and dates separately.
