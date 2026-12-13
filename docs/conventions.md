# Development Conventions

## Code

- Domain logic in pure modules under `src/lib/` (no React/Next/I/O), unit-tested directly.
- Server-only code under `src/server/` (auth, repositories, LLM, HTTP helpers). Never import it from a client component.
- Route handlers stay thin: `withUser` → validate → service → `ok()` / `fail()` (see `api-contracts.md`).
- Validate every untrusted input (request bodies, stored data, AI output) with a pure validator that returns `Result<T>`; do not cast.
- Client components read server data in effects or via fetch, never during render; tolerate errors and empty data.
- Accessible markup: labels, headings, real buttons; locator text must not be a substring of another label (see skill V2 notes).
- No new dependencies without the user's approval; record approvals in the PR.
- No unrelated refactors; note out-of-scope findings in the PR.

## Git workflow

- Never commit new work to `main`. One branch per issue: `p3/<issue-number>-<slug>` (local issue numbers come from `issue-plan.md` until GitHub issues exist).
- Parallel features use git worktrees in a sibling folder:
  ```
  git worktree add ../career-center-wt/<slug> -b p3/<n>-<slug> <base-branch>
  ```
  Run `npm ci` in the new worktree. Record the commands in `evidence/p3/worktrees/`.
- Conventional commit subjects (`feat(scope):`, `test(scope):`, `refactor(scope):`, `docs:`, `chore:`).
- TDD features keep separate commits: `test(x): RED …` → `feat(x): GREEN …` → `refactor(x): …`. Never squash them away.
- Push, PR creation, and merging to `main` happen only with the user's approval (Partner A) or by Partner B for their own branches.

## Pull requests

Use `.github/pull_request_template.md`. Every PR includes:

1. Linked issue and acceptance criteria checklist.
2. Test evidence (commands + results) and, for TDD features, the RED/GREEN/REFACTOR commit hashes.
3. **AI disclosure:** estimated AI contribution (%), tools used (Claude Code, skills, sub-agents, MCP), and what the human actually reviewed.
4. An **independent AI review** from a separate context (a fresh Claude Code session or reviewer sub-agent) that read the diff — findings and how each was resolved.
5. A **human review by the other partner** (an AI review never replaces it).

## C.L.E.A.R. reviews

Source: Fall 2026 lecture *Claude Code Extensibility*, slides "The C.L.E.A.R. Framework" and "The Writer/Reviewer Pattern" (https://johnguerra.co/lectures/aiCoding_fall2026/11_Claude_Code_Extensibility/), confirmed by the user and re-read on 2026-12-12. (Q2, resolved.)

C.L.E.A.R. is the course's structured approach to reviewing AI-generated code.
Every review, whether by the AI reviewer or by the human partner, uses these five
headings:

| Letter | Heading | The reviewer asks |
| --- | --- | --- |
| **C** | Context | Does this code fit the project's architecture and conventions? |
| **L** | Logic | Is the business logic correct? Are edge cases handled? |
| **E** | Evidence | Are there tests? Do they actually verify the behavior? |
| **A** | Architecture | Does it follow established patterns? Any new dependencies? |
| **R** | Risk | Security issues? Performance concerns? Data exposure? |

Project-specific checks under each heading:
- **C:** layers respected (`src/lib` pure, `src/server` server-only, thin route handlers); shared contracts changed only with both partners' review.
- **L:** domain rules: missing evidence is never `confirmed-gap`; AI output is a proposal until the user confirms it.
- **E:** RED/GREEN/REFACTOR commits and evidence files; tests would fail if the behavior broke (beware tests that pass without verifying anything).
- **A:** new dependencies approved and recorded; reuse `withUser`, `readJson`, `getProfileService`, `getLlmClient`.
- **R:** security criteria SA1–SA8 (`security.md`); no secrets, personal data, or raw model output exposed.

## Writer/Reviewer workflow

From the same lecture: **WRITE → REVIEW → REVISE → HUMAN REVIEW.**

1. **WRITE:** the writing session (Agent 1) implements the feature.
2. **REVIEW:** a separate context (Agent 2: a reviewer sub-agent or a fresh
   session) reviews the diff using C.L.E.A.R. Save the review verbatim in
   `evidence/p3/reviews/`.
3. **REVISE:** the writer addresses each finding and records the resolution
   (fixed / accepted / deferred, with a reason).
4. **HUMAN REVIEW:** the other partner reviews the final result in the PR,
   using a C.L.E.A.R.-structured comment. **Never skip this step.** AI reviewing
   AI is useful but not sufficient; a human must sign off.

Note: the AI reviews of issues #2 and #3 (`evidence/p3/reviews/`) were run
before Q2 was resolved. Their structure (findings by severity) is preserved as
historical evidence and is not rewritten. Later reviews use the headings above.

## Definition of Done

A change is done when:

- [ ] Acceptance criteria met and checked off in the PR.
- [ ] Tests added (unit; integration for route handlers; E2E for main UI flows); `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` pass.
- [ ] Coverage did not drop below 70 %.
- [ ] **Security acceptance criteria** (from `security.md`) checked: user id from session only, input validated, AI output validated and confirmed by the user, no secrets in code or logs, errors don't leak internals.
- [ ] Docs/contracts updated when behavior or interfaces changed.
- [ ] Independent AI review done and findings resolved or recorded.
- [ ] Human review by the other partner.
- [ ] AI disclosure filled in.
