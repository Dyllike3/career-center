# Team Ownership (provisional)

Vertical slices: each partner owns their features' UI, logic, API, migrations,
and tests. **Items marked (B-confirm) need Partner B's agreement.**

## Partner A

| Area | Items |
| --- | --- |
| Product | Shared architecture and contracts; auth + user isolation; DB foundation; Career Profile & Evidence migration; AI Resume Import; Adaptive Career Interview; app shell/navigation; Vercel deployment foundation |
| Claude Code | Modular `CLAUDE.md` + auto-memory; `/implement-feature` skill (V3); hooks and their verification; initial conventions |
| Testing | TDD for F1 (auth/isolation), F5 (resume import), F6 (interview) |
| Migrations | `0001_profile`, `0002_interview` |

## Partner B (reserved — Partner A must not implement)

| Area | Items |
| --- | --- |
| Product | Job Center; JD requirement extraction; production Gap Analysis; Portfolio recommendations; time-budgeted Career Planner; Application Tracker |
| Claude Code | Second custom skill (suggested `/review-pr`) and its iteration; independent reviewer and/or security sub-agent |
| CI/CD | GitHub Actions (lint, Prettier, typecheck, tests, E2E, `npm audit`, SAST, coverage gate), AI PR review, Vercel preview + production deploys |
| Testing | TDD for at least one B feature (B-confirm which) |
| Migrations | `0010+`, `0020+`, `0030+` (B-confirm table design in `database-schema.md`) |

## Shared

Architecture/product decisions · cross-reviewing every PR (human review by the
other partner) · worktree-based parallel development · integration and release
testing · sprint planning and retrospectives · blog post and demo video ·
final release and rubric audit.

Each partner writes their **own** standups, human reviews, and 500-word
reflection.

## Change control for shared files

| File(s) | Rule |
| --- | --- |
| `src/lib/contracts.ts`, `docs/api-contracts.md`, `docs/database-schema.md` | PR reviewed by both partners. |
| `src/lib/profile.ts`, `src/server/auth/**`, `src/server/http.ts` | Owner A; B may propose changes via PR. |
| `CLAUDE.md`, `.claude/settings.json`, `.mcp.json` | Either partner; announce in standup. |
| `.github/workflows/**` | Owner B; A reviews. |
| Migrations | Owner per numbering range; never edit an applied migration. |

## Decisions needing Partner B's confirmation

1. Proposed B table designs and endpoints (`database-schema.md`, `api-contracts.md`).
2. Which B feature gets TDD evidence.
3. Whether F10–F12 (P1) are all in scope, given Sprint 2 time.
4. Sprint dates and standup channel (GitHub Discussions vs `docs/sprints/*/standups.md`).
5. Name and scope of the second skill (`/review-pr` suggested).
6. Who records which parts of the demo video; blog post outline split.
