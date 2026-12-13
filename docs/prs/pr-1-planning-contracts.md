## Summary
Closes #1 (local issue #1, Planning docs, shared contracts, Claude Code foundation).

P3 planning docs, shared contracts for both partners, modular `CLAUDE.md`, three Claude Code hooks, and `/implement-feature` V3.

## Acceptance criteria
- [x] Rubric, product requirements, architecture (Mermaid), API contracts, DB schema, conventions, testing, security, team ownership, issue plan, sprint templates
- [x] `src/lib/contracts.ts` shared types (both partners must review)
- [x] `CLAUDE.md` rewritten with `@imports`; homework history preserved
- [x] Hooks: `protect-files` and `guard-bash` (PreToolUse), `lint-changed` (PostToolUse), with a self-test
- [x] Skill V3, with V2 → V3 changes recorded in `docs/skill-iteration.md` and V3 archived
- [x] Issue/PR templates

## Test evidence
- Baseline before the change: `evidence/p3/baseline/` (74 unit tests, 4 E2E)
- Hook self-test: `evidence/p3/hooks/01-…` (17/18, real bug found), `02-…` (20/20 after the fix); live firings in `03-live-session-observations.md`
- No app code changed except the new types file; typecheck and lint pass

## Security checklist (docs/security.md)
- [x] SA6 no secrets (hooks block `.env*` writes and secret-looking commits) · other SAs not applicable (docs only)

## AI disclosure
- **Estimated AI contribution:** __ % (author to fill in; Claude Code drafted nearly all the text and scripts)
- **Tools used:** Claude Code (Claude Opus 5.5), skills: none invoked, sub-agents: none, MCP: none
- **Human review performed by the author:** __

## Independent AI review (REVIEW → REVISE)
C.L.E.A.R. review by a separate sub-agent: `evidence/p3/reviews/pr-1-clear-review.md`. Verdict: request changes (L1 contract comment, R1 hook self-protection, R2 limitation). The REVISE commits are on `p3/7-partner-b-handoff` (PR 4), so this PR shows the reviewed state.

**Decision for the author before merge:** R1 (and C1). Should the hooks also protect `.claude/settings.json`, `.claude/hooks/`, and `docs/skill-versions/v3/`?

## Human review (other partner)
<!-- Partner B: C.L.E.A.R. headings (Context, Logic, Evidence, Architecture, Risk). Please also confirm the B-proposed tables and endpoints. -->
