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

## Independent AI review
Not done for this PR (docs and config). Recorded as a gap. Optionally run one before merging.

## Human review (other partner)
<!-- Partner B: C.L.E.A.R. structure from docs/conventions.md (once Q2 is answered). Please confirm the B-proposed tables and endpoints. -->
