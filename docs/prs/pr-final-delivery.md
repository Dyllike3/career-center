# Draft PR — Final delivery: production QA, /review-pr on #32, parallel QA fixes

**Base:** `main` · **Head:** `p3/21-final-delivery` (local; the user pushes). It includes the PR #33 branch (`p3/final-qa-handoff`, `59633b2`) through a merge commit. If #33 is merged first, this PR's diff shrinks to the new work.

## What and why

1. **Production QA** with Playwright MCP on https://career-center-xi.vercel.app, using one owner-signed-in synthetic account. 27 checks, including **two real OpenAI extractions (both 200; nothing saved until explicit selection)**. Found **QA-1 (medium, Partner B)**: real requirement names are phrases, so saved-job Gap Analysis never matches profile skills. Also QA-2..QA-7. → `evidence/p3/final-qa/`
2. **`/review-pr` V3 actually invoked by the user** on PR #32 range `c7dea63...9475c2f`. The named `pr-reviewer` and `security-reviewer` agents ran in parallel; every medium finding was verified; resolutions recorded. → `evidence/p3/reviews/pr-32-*`
3. **Two parallel worktrees** (C2.13), each driven by its own sub-agent, with overlapping commit times:
   - `p3/21a-home-modules`: the home page lists all 9 modules (QA-2). TDD RED `668d700` → GREEN `2bd40ac` → REFACTOR `2b13b66` (formatting).
   - `p3/21b-quota-route-tests`: guards the 429 quota path. Assertions on the provider class and the resume route, mutation-checked (`9772037`). Production code is unchanged.
4. **Doc fixes from the review**: `api-contracts.md` (429), `architecture.md` (LLM row, D8), `security.md` open items (facts only), `database-schema.md` (quota objects), README migration count, live-extraction record, status banners, checklist, blog draft, demo script, showcase fields.
5. **Local `claude -p` review** under the subscription login (read-only tools), plus documented CI-token options. The GitHub Actions AI review is still skipped. → `evidence/p3/claude-p/`

## Acceptance checklist

- [x] Single-account production browser matrix recorded with redacted screenshots
- [x] Real resume and JD extraction observed (2 of 4 authorized attempts)
- [ ] Two-account browser isolation: **blocked** (no second confirmed synthetic account)
- [ ] Fresh signup email delivery: **blocked** (not tested; confirmation left enabled)
- [x] /review-pr findings verified; resolutions recorded
- [x] Home module list fixed test-first; quota 429 path tested for the provider and the resume route (jobs route: Partner B follow-up)
- [ ] QA-1 fix: Partner B decision
- [ ] Prompt-injection risk decision for the live provider: both partners

## Test evidence (local Windows, `adf036f`; raw output in `evidence/p3/final-delivery/`)

- lint ✔, typecheck ✔, build ✔, secret scan 725 files clean ✔, `npm audit --omit=dev` 0 vulnerabilities ✔
- Prettier on the changed code files ✔. The wrapper script fails on Windows only (`execFileSync("npx")`).
- Vitest: 751/755. The 4 failures are the known Windows `EPERM symlink` cases in `scripts/cli.test.mjs`. Without that file: 746/746, **94.95 % lines**, 92.92 % statements.
- Playwright: 29/30. `job-gap-analysis.spec.ts:11` fails only in the full local run (passes alone, also fails on the base). B-owned; main CI passed 30/30.
- **Remote CI/CodeQL must pass after push**; those results are authoritative.

## AI disclosure

- Claude Code (Opus 5.5) did about 100 % of the code and docs in this PR. Tools: the `/review-pr` skill (user-invoked), named sub-agents (pr-reviewer, security-reviewer, two general-purpose writers in worktrees, claude-code-guide for docs lookup), Playwright MCP, `claude -p`.
- The user signed in manually and supplied the policies and decisions. **The user must still personally review this PR. Their review and percentage are not stated here.**
- No new dependencies. No paid calls apart from the 2 OpenAI extractions the user authorized.

## Independent AI review

The REVIEW step for *this* PR has not run yet. Run `/review-pr main...p3/21-final-delivery` in a fresh session before requesting the human review.

## Human review

Partner B: C.L.E.A.R. review required. In particular, check the shared-contract doc edits (`api-contracts.md`, `database-schema.md`) and QA-1.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
