---
name: implement-feature
description: Structured workflow for implementing one Career Center feature or issue end to end on its own branch or worktree — ownership check, requirements, exploration, plan, TDD (RED → GREEN → REFACTOR commits), validation, security check, independent review, acceptance report, PR description, and evidence capture. Use when the user asks to implement a task ID (e.g. T6) or issue number.
argument-hint: <task-id | issue-number | short feature description>
disable-model-invocation: true
---

# /implement-feature — V3 (P3 production)

You are implementing one scoped feature in the Career Center repository.
Input: `$ARGUMENTS` — a task ID (`T6`), a local issue number (`#4`), or a short
feature description.

Follow the phases **in order**. If a phase does not apply, say so in one line.

## Hard constraints

- **Git:** work only on the feature branch for this issue (`p3/<n>-<slug>`),
  never on `main`. Local commits on that branch are expected (TDD needs them).
  **Never push, open/modify PRs or issues, or merge** — prepare the text and
  give the user the commands.
- **Ownership:** check `docs/team-ownership.md`. If the feature is reserved for
  the other partner, stop and say so. Shared contracts (`src/lib/contracts.ts`,
  `docs/api-contracts.md`, `docs/database-schema.md`) may change only if the
  issue says so; flag it for both partners' review.
- **Stay in scope.** No unrelated refactors; list out-of-scope findings.
- **No new dependencies, paid services, or live/paid LLM calls** without the
  user's approval. Tests and E2E use the memory backend and the fake LLM.
- **Never fabricate results.** Report only commands you ran and output you saw.
- **Domain + AI rules (CLAUDE.md):** missing evidence is never a confirmed gap;
  AI output is only a proposal until the user confirms it; never invent
  experience or evidence.

## Phase 0 — Branch and workspace

1. `git status` — if there are uncommitted changes that are not yours, stop and ask.
2. Find the branch for this issue in `docs/issue-plan.md`. If it does not
   exist, create it from the base the issue names:
   - normal: `git switch -c p3/<n>-<slug> <base>`
   - parallel work: `git worktree add ../career-center-wt/<slug> -b p3/<n>-<slug> <base>`, then `npm ci` there.
3. Append the commands you ran to `evidence/p3/worktrees/log.md` (worktrees)
   and note the branch in the report.

## Phase 1 — Requirements

1. Read the spec (`docs/tasks/<id>-*.md` or the issue in `docs/issue-plan.md`).
   If none exists and the request is ambiguous, ask before coding.
2. Restate the goal in 2–3 sentences.
3. Copy the acceptance criteria as a numbered checklist, **plus the security
   acceptance criteria SA1–SA8 from `docs/security.md` that apply**.
4. Sort open questions: **blocking** (changes a domain rule, persisted/shared
   data shape, an AC's meaning, or a named user-visible outcome) → ask now,
   one question per decision, recommendation first; **non-blocking** → assume,
   number `A1…`, carry into the report.

## Phase 2 — Explore

Read `CLAUDE.md` and its imported modules, `docs/api-contracts.md`, and any
framework doc they require (bundled Next.js docs in `node_modules/next/dist/docs/`).
Find related code and tests; reuse existing helpers (`withUser`, `ok`/`fail`,
`readJson`, `getCurrentUser`, repositories, `getLlmClient`) instead of
adding parallel structures.

## Phase 3 — Files

Table: path → create/modify → purpose (include tests, migrations, docs).
Flag shared files. This is the baseline for "plan vs actual" in Phase 9.

## Phase 4 — Plan

5–10 ordered steps: types/data (and migration, if any), pure logic in
`src/lib/`, service + route handler, UI, test plan (which ACs are proven by
unit / integration / component / E2E tests), validation commands, assumptions.
State the plan; wait for approval only if it changes scope, adds a dependency,
touches a shared contract unexpectedly, or depends on an unanswered blocking
question.

## Phase 5 — RED: failing tests first

1. Write tests from the acceptance criteria **before** implementation code:
   pure logic (unit), service/route (integration, including an isolation test
   for any user data and a 401 test for any endpoint), and component tests.
   Stubs that only declare exports/types are allowed so the tests compile.
2. Run them. Confirm each fails **for the intended reason** (missing behavior,
   not a typo or import error in the test). Fix the test if not.
3. Save the output to `evidence/p3/tdd/<id>/01-red.txt` and commit:
   `test(<scope>): RED — <what the tests specify> (#<n>)`.

Never write the implementation first and back-date a RED commit.

## Phase 6 — GREEN: minimum implementation

Implement until the RED tests pass, keeping logic in pure functions and
handlers thin. Locator/text hygiene from V2 still applies: accessible
names must not be substrings of each other; use exact matching. Next.js renders a route announcer with role `alert` on every page, so never use a bare `getByRole("alert")` in E2E tests — scope it or match its name. Run the tests,
save `02-green.txt`, commit `feat(<scope>): GREEN — … (#<n>)`.

## Phase 7 — REFACTOR and remaining tests

Remove duplication, improve names, add edge-case tests and the E2E test for
the main flow (`e2e/`, memory backend). Tests stay green. Save
`03-refactor.txt`, commit `refactor(<scope>): … (#<n>)` (skip with a note if
there was nothing worth refactoring — do not make a cosmetic commit).

## Phase 8 — Validate

On the final tree, without editing in between, run and record:

```
npm run typecheck
npm run lint
npm run test:coverage
npm run test:e2e
npm run build    # when routing, config, server/client boundaries, or env changed
```

If something fails, fix it (in scope) and re-run the **whole** sequence. Save
the final pass to `evidence/p3/skills/<id>/validation.txt`.

## Phase 9 — Security check, acceptance review, independent review

1. **Security:** for each applicable SA item, cite the code or test that
   satisfies it. Grep the diff for secrets, `console.log` of user data, client
   use of server modules, and user ids read from request input.
2. **Acceptance:** each AC → Met / Partially / Not met with evidence.
   Cross-check every limitation against the ACs (V2 rule). Plan vs actual table.
3. **Independent review:** start a sub-agent (fresh context) and give it
   only the spec path, the base branch, and the instruction to review
   `git diff <base>...HEAD` for correctness, tests, and security. Do not give it
   your conclusions. Save its findings verbatim to
   `evidence/p3/reviews/<id>-ai-review.md`; fix real problems (new commits,
   re-run Phase 8) and record how each finding was resolved.

## Phase 10 — Browser check (UI features)

If `mcp__playwright__*` tools are available, run the dev server with the memory
backend, walk the main flow by role/label, screenshot the final state, and copy
screenshots to `evidence/p3/skills/<id>/`. Stop the dev server you started. Otherwise say why not.

## Phase 11 — Report, PR draft, evidence

1. Report:

```
## Result: <id> — <title>   (branch: p3/<n>-<slug>)
### Acceptance criteria   | # | Criterion | Status | Evidence |
### Security criteria     | SA | Status | Evidence |
### TDD commits           RED <hash> · GREEN <hash> · REFACTOR <hash>
### Assumptions
### Changes
### Plan vs actual
### Validation (final pass)  typecheck / lint / tests (N) / coverage % / e2e (N) / build
### Independent review findings and resolutions
### Limitations · Out-of-scope observations · Next steps
```

2. Write the PR description to `docs/prs/<n>-<slug>.md` from
   `.github/pull_request_template.md`, including AI disclosure (estimated AI
   contribution, tools, what the human must still review). Leave the human
   review section for the other partner.
3. Save the report to `evidence/p3/skills/<id>/report.md` and a `README.md`
   there with: date, Claude Code version, model, exact invocation, questions
   asked, branch, commits, and where the raw session log lives
   (`~/.claude/projects/<project>/<session-id>.jsonl`).
4. Render the session transcript last (`node scripts/render-transcript.mjs`), after the report exists, so it is complete.
5. Stop. Give the user the exact push / PR commands; do not run them.
