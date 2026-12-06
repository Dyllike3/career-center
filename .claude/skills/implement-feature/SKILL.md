---
name: implement-feature
description: Structured workflow for implementing one Career Center feature or task from its spec (e.g. T1, T2) — requirements, codebase exploration, plan, implementation, tests, validation, acceptance review, report, and evidence capture. Use when the user asks to implement a task ID or a named feature end to end.
argument-hint: <task-id or short feature description>
disable-model-invocation: true
---

# /implement-feature — V2

You are implementing a single, scoped feature in the Career Center repository.
Input: `$ARGUMENTS` — a task ID (e.g. `T1`) or a short feature description.

Follow the phases below **in order**. Do not skip a phase; if a phase does not
apply, say so in one line and move on.

## Hard constraints

- **No git writes without approval.** Do not `git commit`, `git push`, create
  branches, or open PRs unless the user explicitly asks in this session.
- **Stay in scope.** Only change what the acceptance criteria require. No
  unrelated refactors, renames, formatting sweeps, or dependency upgrades. If you
  notice something worth fixing outside scope, list it in the final report.
- **No new dependencies** (npm packages, services, APIs, databases, auth)
  without asking first and explaining why the existing stack is insufficient.
- **No live LLM / paid API calls.** Use deterministic logic unless the user
  approves otherwise.
- **Never fabricate results.** Report only commands you actually ran and the
  output you actually saw. If something was not run or not verified, say so.
- **Domain rule:** missing evidence is never the same as a confirmed gap.
  Unknown stays unknown unless the user or data says otherwise.

## Phase 1 — Understand the requirements

1. Resolve the input:
   - If it looks like a task ID, read the matching spec in `docs/tasks/`
     (e.g. `T1` → `docs/tasks/T1-*.md`).
   - Otherwise treat `$ARGUMENTS` as the feature description.
   - If no spec exists and the description is ambiguous, ask the user before
     writing code.
2. Restate the goal in 2–3 sentences.
3. List the acceptance criteria as a numbered checklist (copy them from the
   spec; if there is no spec, draft them and ask the user to confirm).
4. List explicit non-goals, then sort every open question into one of two
   kinds:
   - **Blocking — ask now.** The spec leaves it open *and* it changes a domain
     rule, the persisted data shape, how an acceptance criterion is read, or a
     user-visible outcome the spec explicitly names. Ask before writing code,
     with one focused question per decision and your recommended option first
     (use the question tool if one is available).
   - **Non-blocking — assume.** A reasonable default exists and the choice is
     easy to change later (wording, layout, which of two equivalent validations
     to show). Pick the default, number it `A1`, `A2`, … and carry it into the
     plan and the final report. Do not leave assumptions only in passing
     narration.

## Phase 2 — Explore the codebase

1. Read `CLAUDE.md`, `AGENTS.md` (if present), and every project document or
   bundled framework doc they tell you to read before coding. Note any binding
   rules they contain (e.g. "read the bundled Next.js docs first").
2. Find the code relevant to this feature (routes in `src/app/`, shared logic
   in `src/lib/`, components, existing tests in `src/**/*.test.ts(x)` and
   `e2e/`).
3. Note existing patterns to reuse (naming, file layout, state handling,
   styling, test style). Prefer extending existing code over adding parallel
   structures.

## Phase 3 — Identify affected components and files

Produce a short table: file path → create / modify → purpose. Include test
files. Flag anything that touches shared code used by other features.

This table is the baseline for the **plan vs actual** check in Phase 8: when
you later add, drop, or repurpose a file, or change an approach named in the
plan, keep a one-line note of what changed and why.

## Phase 4 — Implementation plan

Write a concise, ordered plan (5–10 steps) covering:

- Data model / types and where state lives (including persistence, if needed).
- Pure logic separated from UI so it can be unit-tested.
- UI changes and how a user reaches the feature.
- Test plan: which behaviors get unit tests, which get an e2e test.
- Validation commands you will run.
- The assumptions `A1…An` from Phase 1.

Present the plan to the user. If the plan changes scope, adds a dependency, or
depends on a **blocking** decision that is still unanswered, **wait for
approval**. Otherwise state the plan and proceed.

## Phase 5 — Implement

- Implement in small steps following the plan.
- Keep domain logic in pure TypeScript functions (`src/lib/…`) and keep
  components thin.
- Use accessible markup (labels for inputs, real buttons, headings) so the
  feature is testable by role/label in Testing Library, Playwright, and
  browser automation. In particular:
  - Controls repeated per item (Edit/Remove buttons, per-row inputs) need a
    **unique accessible name** that includes the item, e.g.
    `aria-label={\`Remove ${skill.name}\`}`. Do not build names out of visually
    hidden `<span>` text: whitespace at element boundaries can collapse
    ("Remove" + " Docker" → "RemoveDocker").
  - Before writing tests, list the page's labels, headings and region names
    and look for texts that **contain one another** (e.g. "Status" inside
    "Statuses", "Skills" inside "Required skills"). Rename them, or plan to use
    exact matching.
- Do not leave dead code, debug logging, or TODOs without mentioning them in
  the report.

## Phase 6 — Tests

- Add or update unit tests (Vitest + Testing Library) for the pure logic and
  key component behavior, including edge cases named in the acceptance
  criteria.
- Add or update at least one Playwright e2e test in `e2e/` for the main user
  flow when the feature has UI.
- Tests must assert behavior from the acceptance criteria, not implementation
  details.
- Locators must match exactly one element:
  - Playwright `getByLabel` / `getByText` / `getByRole({ name })` match
    **substrings** by default. Pass `{ exact: true }` whenever the text could
    appear inside another label, heading or region name.
  - Testing Library string matchers are exact, but a **regex** name is a
    substring match. Anchor it (`/^Edit TypeScript$/`) or use a string.
  - Scope repeated items first (`getByRole("listitem", { name })`, then
    `within(...)` or `locator.getBy…`) instead of relying on global uniqueness.

## Phase 7 — Validate

Run, in this order, and record the real result of each:

```
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

Run `npm run build` if you changed routing, config, or server/client
boundaries. If a command fails, fix the cause (within scope) and re-run. If you
cannot fix it, stop and report the failure with the relevant output.

**Final pass:** after the *last* code or test edit, run the whole sequence
again on the final tree, without editing in between. The validation section of
the report uses only this final pass; earlier failures and their fixes go
under "Issues found during validation". Save the final pass's full output for
Phase 10.

## Phase 8 — Acceptance review

1. Go through the acceptance checklist from Phase 1 one item at a time. For
   each, mark **Met / Partially met / Not met** and cite the evidence (test
   name, file, or observed behavior).
2. **Report accuracy check.** Every statement you are about to put in the
   report (changes, limitations, assumptions) must match the code and tests.
   Cross-check each limitation against the acceptance criteria: if it
   contradicts one, either it is a defect (fix it, or mark the criterion Not
   met) or it is a wording error (fix the wording). Be precise about optional
   versus required inputs and about what is validated versus only accepted.
3. **Plan vs actual.** Compare the final file list and approach with the
   Phase 3 table and Phase 4 plan, and list every difference with its reason.
4. Re-read the diff (`git diff` plus untracked files) looking for scope creep,
   leftover debug code, and violations of the hard constraints.

## Phase 9 — Browser check (when the feature has UI)

If Playwright MCP tools (`mcp__playwright__*`) are available in this session:
start the dev server, walk the main user flow from the acceptance criteria in
the browser using role/label targeting, and take at least one screenshot of
the finished state. If the tools are not available, or you skip this, say so
in the report. Never describe a screen you did not actually observe.

## Phase 10 — Report and evidence

End with a report in this shape:

```
## Result: <task-id> — <title>

### Acceptance criteria
| # | Criterion | Status | Evidence |

### Assumptions
- A1 … (non-blocking decisions made without asking)

### Changes
- <file> — <what/why>

### Plan vs actual
| Planned | Actual | Why |

### Validation (final pass on the final tree)
- typecheck: <pass/fail>
- lint: <pass/fail>
- unit tests: <N passed / M failed>
- e2e tests: <N passed / M failed>
- build: <pass/fail/not run>
- browser check: <done (screenshot path) / not done (why)>

### Issues found during validation
### Limitations and known issues
### Out-of-scope observations
### Suggested next steps
```

Then save the evidence for this run under `evidence/skill-v2/` (this skill's
version), using `NN-short-description.ext` names:

- the full output of the final validation pass;
- the final report, verbatim;
- screenshots from Phase 9 (copied out of `.playwright-mcp/`), if any;
- a `README.md` listing each file with when and how it was captured, plus
  session facts: date, Claude Code version, model, the exact invocation, the
  questions asked, and where the raw session log lives
  (`~/.claude/projects/<project>/<session-id>.jsonl`; it can be rendered with
  `node scripts/render-transcript.mjs`).

Only save real output. Do not edit captured output except to redact personal
data (say where you redacted).

Then stop. Do not commit. Ask the user whether they want the changes
committed.
