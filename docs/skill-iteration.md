# `/implement-feature` — Skill Iteration Log

This log records how the skill changed and **why**, based only on what was
observed while actually running it. Each observation links to evidence.

| Version | Snapshot | Used on | Status |
| --- | --- | --- | --- |
| V1 | [v1/SKILL.md](skill-versions/v1/SKILL.md) | T1 — Career Profile | Executed 2026-12-05 (see below) |
| V2 | [v2/SKILL.md](skill-versions/v2/SKILL.md) | T2 — Gap Analysis | Executed 2026-12-06 (see below) |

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

Written 2026-12-05 after the V1 evaluation above. Every change cites the
observation that motivated it; nothing was added without one. Diff:
`git diff --no-index docs/skill-versions/v1/SKILL.md docs/skill-versions/v2/SKILL.md`.

| # | Change in V2 | Where | Motivated by | Expected benefit |
| --- | --- | --- | --- | --- |
| C1 | Phase 2 reads `AGENTS.md` and any docs it or CLAUDE.md marks as required, and records the binding rules | Phase 2.1 | O11 | Framework rules (bundled Next.js 16 docs) are followed on purpose, not by luck |
| C2 | Open questions are sorted into **blocking** (ask now: domain rules, persisted data, how an AC is read, outcomes the spec names) and **non-blocking** (assume, number as `A1…`, carry into the plan and report). Phase 4 waits only on unanswered blocking questions | Phase 1.4, Phase 4, report `### Assumptions` | O1 (keep), O2 | Keeps V1's good clarification behavior; makes silent choices visible and reviewable; stops the rule from being too broad to follow |
| C3 | The Phase 3 file table is the baseline; deviations are noted as they happen and reported in a **Plan vs actual** table | Phase 3, Phase 8.3, report | O3 | The reviewer sees why the change differs from the plan |
| C4 | Accessibility and locator rules: unique per-item accessible names via `aria-label`, no visually hidden text concatenation, a check of labels that contain one another, Playwright `{ exact: true }`, anchored regexes in Testing Library, scope repeated items first | Phase 5, Phase 6 | O4, O5 | Avoids the two fix-and-rerun cycles seen in V1 |
| C5 | **Final pass**: after the last edit, run all checks once more without changes; the report uses only that pass and lists earlier failures separately | Phase 7, report | O6 | The reported results describe the tree actually delivered |
| C6 | **Report accuracy check**: every report statement is checked against code and tests, limitations are cross-checked against ACs, and wording must be precise about optional vs required and validated vs accepted | Phase 8.2 | O7 | Prevents contradictions like "URL must be filled in" |
| C7 | New evidence step: save final validation output, the verbatim report, screenshots and a README with session facts under `evidence/skill-v2/` | Phase 10 | O8 | Assignment evidence is produced as part of the run, not rebuilt afterwards |
| C8 | Browser check with Playwright MCP when available (walk the main flow, take a screenshot), otherwise say it was skipped | Phase 9 | O9 | Visual criteria are actually observed; honest reporting kept |

**Kept unchanged from V1:** the hard constraints (O10), task-ID resolution,
phase order through Phase 8, the per-criterion acceptance table, "never
fabricate", the domain rule, `disable-model-invocation: true` (only the user
starts it), and ending by asking before committing.

**Not changed (considered, no supporting observation):** splitting work into
sub-agents, adding hooks, timing or token budgets. V1 showed no problem these
would fix.

## V2 execution — T2 (Phase 4)

Run on 2026-12-06 in the same Claude Code session (2.1.332, Claude Opus 5.5).
The user typed `/implement-feature T2` at 22:35:07Z, and the injected text began
`# /implement-feature — V2`. The final report came at 22:42:20Z, about 7 minutes
later, including the Playwright MCP browser check. T2 was committed as
`a56046e` under the user's standing approval for milestone commits. Evidence:
[evidence/skill-v2/](../evidence/skill-v2/README.md) and
[evidence/mcp/](../evidence/mcp/README.md).

| # | Observation (what actually happened) | Impact | Future change? |
| --- | --- | --- | --- |
| N1 | Phase 1 asked nothing and listed six numbered assumptions (A1–A6), repeated in the report | Choices are visible and reviewable (C2 worked) | Keep |
| N2 | One borderline case: V2 calls any change to saved data blocking, but T2 adds a **new** storage key and leaves T1's data alone. I read the rule as covering changes to existing data, and said so in Phase 1 | The rule needed interpreting | V3: reword to "changes the shape of data that is already persisted" |
| N3 | Phase 2 read AGENTS.md's rule and skimmed the bundled Next.js guides before coding | C1 worked; nothing in the docs affected T2 | Keep |
| N4 | The pre-test name check spotted that a "Target role" region would collide with a "Target role" label, and noted overlapping text ("Unknown" inside "Profile: Unknown, …"). The input was named "Role name" and tests scoped by region with `exact: true` | **0** test failures; all checks passed first time (V1 had 2 fix cycles) | Keep |
| N5 | The final pass ran all five commands with no edits in between and was saved verbatim | The reported results match the delivered tree (C5 worked) | Keep |
| N6 | The accuracy check found a wrong number in the draft report (24 tests in `gapAnalysis.test.ts`; the verbose run showed 23) and fixed it before saving | Caught a V1-style report error (C6 worked) | Keep |
| N7 | The report has a Plan vs actual table with two real differences (dead "Planned" branch removed; profile CSS module reused) | C3 worked | Keep |
| N8 | The Phase 9 browser check became a full Playwright MCP walkthrough: 45 tool calls, 5 screenshots, 0 console errors | The UI was actually observed (C8 worked) | Keep |
| N9 | Phase 9 starts a dev server but V2 never says to stop it; I stopped it by hand | A leftover process would be possible | V3: "stop the dev server you started" |
| N10 | Snapshots show Next.js's route announcer as an `alert` node on every page | A bare `getByRole("alert")` in a real browser could match it | V3: add to the locator rules |
| N11 | The skill ends with "do not commit, ask". The user had already approved milestone commits in this session, so I committed after the run and said so | No conflict here, but the skill doesn't mention standing approval | V3: "unless the user has already approved commits for this work" |
| N12 | Evidence was written during the run (C7), but the session transcript can only be rendered after the report exists, so it is a snapshot taken at render time | Small ordering wrinkle | V3: render the transcript as the last step |

## V1 vs V2 comparison

| Measure | V1 on T1 | V2 on T2 |
| --- | --- | --- |
| Clarifying questions | 1 (blocking, good) | 0 (nothing blocking; 6 assumptions listed) |
| Assumptions visible in the report | No (one progress note) | Yes (A1–A6) |
| Test failures before green | 2 (accessible name; ambiguous locator) | 0 |
| Final validation on the untouched final tree | No (unit tests not re-run after last edit) | Yes, saved verbatim |
| Errors in the final report | 1 (evidence URL "must be filled in") | 0 in the delivered report (1 caught and fixed by the accuracy check) |
| Plan vs actual reported | No | Yes |
| Browser verification | None | Playwright MCP walkthrough, 5 screenshots |
| Evidence produced by the run | None (rebuilt later) | Report, validation output, transcript, screenshots |
| Time to final report | ~5.5 min | ~7 min (includes the browser walkthrough) |

**What this comparison can and can't show.** Both runs used the same model in
the same session, so the agent running V2 had also written V2 and remembered
V1's mistakes. T2 is a different feature from T1, and it reused T1's patterns.
Some of the improvement is therefore experience or task difference, not the
skill text alone. What *can* be tied to the text is that each new step (name
check, final pass, accuracy check, plan vs actual, browser check, evidence)
was carried out as written and left an artifact. A fresh session running V2
on a new task would be the cleaner test.

## V2 → V3 changes (P3 production, 2026-12-12)

V3 adapts the skill from a solo, localStorage-only homework to the two-partner
production project. Sources: V2 observations N9–N12 above (from the real T2
run), plus limitations found when checking V2 against the P3 requirements
(TDD, branch-per-issue, security gates, PR workflow). The second group comes
from reading V2 against new requirements, **not** from a failed run; V3 still
has to be validated on a real task (T6) before it counts as iterated from use.

| # | Change | Source |
| --- | --- | --- |
| C9 | Phase 0: create/enter the issue branch or a worktree; log worktree commands | P3 requires branch-per-issue and worktree evidence; V2 forbade creating branches |
| C10 | Tests move **before** implementation: RED → GREEN → REFACTOR, each saved to `evidence/p3/tdd/<id>/` and committed | V2 implemented (Phase 5) before testing (Phase 6) — test-last order cannot produce the required RED commits |
| C11 | Local commits on the feature branch are expected; push/PR/merge still never | V2 "no git writes" conflicts with committing RED before GREEN; N11 |
| C12 | Ownership check against `docs/team-ownership.md` | Partner B's reserved features must not be implemented by Partner A's sessions |
| C13 | Security acceptance criteria (SA1–SA8) in requirements, plus a security check of the diff | P3 security gates; V2 had no security step |
| C14 | Independent sub-agent review of the diff (fresh context, spec + diff only) with findings saved | P3 writer/reviewer requirement |
| C15 | Validation uses `test:coverage`; PR description drafted to `docs/prs/` with AI disclosure | P3 coverage and AI-disclosure requirements |
| C16 | Evidence path `evidence/p3/skills/<id>/` instead of the hard-coded `evidence/skill-v2/` | V2 path only fit the homework |
| C17 | Stop the dev server after the browser check | N9 |
| C18 | Locator rule for the Next.js route announcer `alert` | N10 |
| C19 | Render the session transcript as the last step | N12 |
| C20 | Reuse production helpers (`withUser`, `readJson`, repositories, `getLlmClient`); memory backend + fake LLM in tests | Prevents parallel structures in the new server layer |

V3 is archived at `docs/skill-versions/v3/SKILL.md` (identical to the active
skill at the time of writing). First planned real use: `/implement-feature T6`
(Adaptive Interview) in its own worktree, invoked by the user.

## Pending observations for a possible V4 (not applied)

Recorded 2026-12-12, before the first V3 run. The skill is **not** changed
before that run, so the T6 evidence reflects V3 as archived.

| # | Observation | Source | Candidate change |
| --- | --- | --- | --- |
| P1 | The course defines C.L.E.A.R. (Context, Logic, Evidence, Architecture, Risk) and the workflow WRITE → REVIEW → REVISE → HUMAN REVIEW. V3 Phase 9 asks for an independent review "for correctness, tests, and security" without naming C.L.E.A.R. `conventions.md` (imported by `CLAUDE.md`) now requires the headings, so a V3 run should still see the rule. | Course lecture 11 slides; Q2 resolved | Phase 9: require C.L.E.A.R. headings in the reviewer prompt and in `evidence/p3/reviews/`. Decide after checking whether the T6 run followed the rule from `conventions.md` alone. |
