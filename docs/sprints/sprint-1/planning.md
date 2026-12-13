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
