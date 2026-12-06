---
name: implement-feature
description: Structured workflow for implementing one Career Center feature or task from its spec (e.g. T1, T2) — requirements, codebase exploration, plan, implementation, tests, validation, acceptance review, and a final report. Use when the user asks to implement a task ID or a named feature end to end.
argument-hint: <task-id or short feature description>
disable-model-invocation: true
---

# /implement-feature — V1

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
4. List explicit non-goals and any open questions. Ask blocking questions now;
   note non-blocking assumptions and continue.

## Phase 2 — Explore the codebase

1. Read `CLAUDE.md` and any project conventions it points to.
2. Find the code relevant to this feature (routes in `src/app/`, shared logic
   in `src/lib/`, components, existing tests in `src/**/*.test.ts(x)` and
   `e2e/`).
3. Note existing patterns to reuse (naming, file layout, state handling,
   styling, test style). Prefer extending existing code over adding parallel
   structures.

## Phase 3 — Identify affected components and files

Produce a short table: file path → create / modify → purpose. Include test
files. Flag anything that touches shared code used by other features.

## Phase 4 — Implementation plan

Write a concise, ordered plan (5–10 steps) covering:

- Data model / types and where state lives (including persistence, if needed).
- Pure logic separated from UI so it can be unit-tested.
- UI changes and how a user reaches the feature.
- Test plan: which behaviors get unit tests, which get an e2e test.
- Validation commands you will run.

Present the plan to the user. If the plan changes scope, adds a dependency, or
makes a design decision the spec leaves open, **wait for approval**. Otherwise
state the plan and proceed.

## Phase 5 — Implement

- Implement in small steps following the plan.
- Keep domain logic in pure TypeScript functions (`src/lib/…`) and keep
  components thin.
- Use accessible markup (labels for inputs, real buttons, headings) so the
  feature is testable by role/label in Testing Library, Playwright, and
  browser automation.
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

## Phase 8 — Acceptance review

Go through the acceptance checklist from Phase 1 one item at a time. For each,
mark **Met / Partially met / Not met** and cite the evidence (test name, file,
or observed behavior). Re-read the diff (`git diff`) looking for scope creep,
leftover debug code, and violations of the hard constraints.

## Phase 9 — Report

End with a report in this shape:

```
## Result: <task-id> — <title>

### Acceptance criteria
| # | Criterion | Status | Evidence |

### Changes
- <file> — <what/why>

### Validation
- typecheck: <pass/fail>
- lint: <pass/fail>
- unit tests: <N passed / M failed>
- e2e tests: <N passed / M failed>
- build: <pass/fail/not run>

### Limitations and known issues
### Out-of-scope observations
### Suggested next steps
```

Then stop. Do not commit. Ask the user whether they want the changes
committed.
