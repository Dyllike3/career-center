# `/implement-feature` — Skill Iteration Log

This log records how the skill changed and **why**, based only on what was
observed while actually running it. Each observation links to evidence.

| Version | Snapshot | Used on | Status |
| --- | --- | --- | --- |
| V1 | [v1/SKILL.md](skill-versions/v1/SKILL.md) | T1 — Career Profile | Executed 2026-12-05 (see below) |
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

Run on 2026-12-05 in Claude Code 2.1.332 (desktop app, Code tab) with Claude
Opus 5.5. The user typed `/implement-feature T1`. About 5.5 minutes elapsed
from invocation to the final report; the commit (`68a0316`) came later, at
the user's separate request. Full evidence, with transcript timestamps for
each observation: [evidence/skill-v1/](../evidence/skill-v1/README.md).

| # | Observation (what actually happened) | Impact | V2 change? |
| --- | --- | --- | --- |
| O1 | Phase 1 found the open question (what `demonstrated` falls back to when evidence is removed) and asked one targeted question before coding | Correct behavior; kept the domain rule intact | **Keep** |
| O2 | Three other open choices were made without asking and recorded only in a one-line progress note. V1's "wait for approval on any open design decision" was too blunt to apply literally | Assumptions were easy to miss and absent from the report | Yes → C2 |
| O3 | The Phase 3 file table listed 7 rows; the final change had 3 extra files and swapped "read storage in an effect" for `useSyncExternalStore`. The report never reconciled plan and actual | Reviewer can't see the drift | Yes → C3 |
| O4 | Unit test failed: a visually hidden `<span> {name}</span>` collapsed into the accessible name "RemoveDocker" | One fix-and-rerun cycle | Yes → C4 |
| O5 | e2e strict-mode failure: Playwright `getByLabel("Status")` matched as a substring and also hit a "Statuses" region | One fix-and-rerun cycle | Yes → C4 |
| O6 | After the last edit, only e2e, build and lint were re-run, not the unit tests | Final tree not fully validated in one pass | Yes → C5 |
| O7 | The report said the evidence URL "must be filled in". That is false: it is optional in the code, in the tests and in AC3. Phase 8 checked the ACs but not the report's other claims | Inaccurate deliverable; needed a later correction | Yes → C6 |
| O8 | Nothing was saved to `evidence/` (CLAUDE.md requires it); it had to be rebuilt afterwards | Missing assignment artifacts | Yes → C7 |
| O9 | The UI was never checked in a real browser, even though Playwright MCP was configured (the report admitted this) | Visual criteria such as AC6 rested only on code and tests | Yes → C8 (optional, honest-reporting rule kept) |
| O10 | Hard constraints held: no commit before asked, no dependencies, no scope creep | Correct | **Keep** |
| O11 | `AGENTS.md` (read the bundled Next.js docs first) was found only by chance; V1 points only at CLAUDE.md | Fragile | Yes → C1 |

The closeout re-ran validation at `68a0316`: typecheck, lint, 45/45 unit,
3/3 e2e and build all pass. It found no acceptance-criteria violations. The URL
issue (O7) was a documentation error, and the correction is recorded in the
evidence README.

## V1 → V2 changes (Phase 3)

*To be written after Phase 2. Each change must cite an observation above.*

## V2 execution — T2 (Phase 4)

*To be filled in from the real session, using the same template so V1 and V2
can be compared.*

## V1 vs V2 comparison

*To be written after Phase 4.*
