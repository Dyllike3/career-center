# `/implement-feature` — Skill Iteration Log

This log records how the skill changed and **why**, based only on what was
observed while actually running it. Each observation links to evidence.

| Version | Snapshot | Used on | Status |
| --- | --- | --- | --- |
| V1 | [v1/SKILL.md](skill-versions/v1/SKILL.md) | T1 — Career Profile | Written 2026-12-05; not yet executed |
| V2 | `skill-versions/v2/SKILL.md` | T2 — Gap Analysis | Not yet written (Phase 3) |

The live skill is always `.claude/skills/implement-feature/SKILL.md`; the
snapshots are frozen copies, and git history holds every intermediate edit.

## V1 design (2026-12-05)

V1 was written to be a complete, usable workflow — not deliberately weakened:

- 9 ordered phases: requirements → explore → affected files → plan → implement
  → tests → validate → acceptance review → report.
- Hard constraints: no git writes without approval, stay in scope, no new
  dependencies or LLM APIs without asking, never fabricate results, and the
  domain rule "missing evidence ≠ confirmed gap".
- Resolves task IDs to `docs/tasks/T<n>-*.md`.
- Fixed validation sequence (typecheck, lint, unit, e2e, optional build).
- Structured final report with a per-criterion acceptance table.
- `disable-model-invocation: true` so it only runs when the user invokes it.

## V1 execution — T1 (Phase 2)

*To be filled in from the real session. Template:*

| # | Observation (what actually happened) | Evidence | Impact | V2 change? |
| --- | --- | --- | --- | --- |
| | | | | |

Session facts to record: date, Claude Code version, model, whether the skill
was invoked correctly, phases followed/skipped, questions asked, validation
results, acceptance table accuracy, anything done that the skill forbade.

## V1 → V2 changes (Phase 3)

*To be written after Phase 2. Each change must cite an observation above.*

## V2 execution — T2 (Phase 4)

*To be filled in from the real session, using the same template so V1 and V2
can be compared.*

## V1 vs V2 comparison

*To be written after Phase 4.*
