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

The course defines C.L.E.A.R.; that definition is not in this repository and
we do not guess its expansion. **Open item Q2:** paste the course definition
here, then use it as the heading structure of every PR review comment.

```
<!-- paste the course's C.L.E.A.R. definition here -->
```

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
