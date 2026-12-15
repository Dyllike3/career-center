# Draft PR — Final delivery: production QA, /review-pr on #32, parallel QA fixes

**Base:** `main` · **Head:** `p3/21-final-delivery` (the user pushes; opened as PR #34). It includes the PR #33 branch (`p3/final-qa-handoff`, `59633b2`) through a merge commit. If #33 is merged first, this PR's diff shrinks to the new work.

## What and why

1. **Production QA** with Playwright MCP on https://career-center-xi.vercel.app, using one owner-signed-in synthetic account. 27 checks, including **two real OpenAI extractions (both 200; nothing saved until explicit selection)**. Found **QA-1 (medium, Partner B)**: real requirement names are phrases, so saved-job Gap Analysis never matches profile skills. Also QA-2..QA-7. → `evidence/p3/final-qa/`
2. **`/review-pr` V3 actually invoked by the user** on PR #32 range `c7dea63...9475c2f`. The named `pr-reviewer` and `security-reviewer` agents ran in parallel; every medium finding was verified; resolutions recorded. → `evidence/p3/reviews/pr-32-*`
3. **Two parallel worktrees** (C2.13), each driven by its own sub-agent, with overlapping commit times:
   - `p3/21a-home-modules`: the home page lists all 9 modules (QA-2). TDD RED `668d700` → GREEN `2bd40ac` → REFACTOR `2b13b66` (formatting).
   - `p3/21b-quota-route-tests`: guards the 429 quota path. Assertions on the provider class and the resume route, mutation-checked (`9772037`). Production code is unchanged.
4. **Doc fixes from the review**: `api-contracts.md` (429), `architecture.md` (LLM row, D8), `security.md` open items (facts only), `database-schema.md` (quota objects), README migration count, live-extraction record, status banners, checklist, blog draft, demo script, showcase fields.
6. **Final REVISE pass (2026-12-15), Partner A features only, authorized by the owner:**
   - **Resume Import proposals are opt-in.** They start unselected, as Job Center's do, so a planted, verbatim-quoted Demonstrated claim can no longer be saved with one click (review S1). Validation, the evidence rule and duplicate skipping are unchanged. This is a **partial** prompt-injection mitigation: a user can still tick a plausible planted claim (`docs/security.md`). TDD: RED `dcb6325`, GREEN `5f2e3b8`, REFACTOR `7b680f9`.
   - **Unsaved profile drafts are guarded on internal navigation** (Partner B's live finding on this PR). The profile page asks before a same-site link discards a typed skill edit, typed evidence or a typed new skill name ("You have an edit that is not saved yet…"), or a submitted save that failed ("Your latest changes are not saved yet…"). Cancel keeps the input. A save still in flight does not block navigation (the request continues), but reload and tab close still warn. TDD: RED `fde4523`, GREEN `dec2304`; RED `0864df4`, GREEN `9fbdbca`; RED `732cd30`, GREEN `f00aaae`. Real-browser E2E test `3786e8f`, mutation-checked.
   - **Independent review** by the named `pr-reviewer` and `security-reviewer` agents (both "approve with changes"). The medium findings were fixed or documented; see `evidence/p3/reviews/final-revise-resolutions.md`.
   - **Known limits (not fixed):** the browser Back/Forward buttons, Sign out, and a save that is in flight at navigation and fails afterwards can still lose input without a prompt.
7. **Local `claude -p` review** under the subscription login (read-only tools), plus documented CI-token options. The GitHub Actions AI review is still skipped. → `evidence/p3/claude-p/`

## Acceptance checklist

- [x] Single-account production browser matrix recorded with redacted screenshots
- [x] Real resume and JD extraction observed (2 of 4 authorized attempts)
- [ ] Two-account browser isolation: **blocked** (no second confirmed synthetic account)
- [ ] Fresh signup email delivery: **blocked** (not tested; confirmation left enabled)
- [x] /review-pr findings verified; resolutions recorded
- [x] Home module list fixed test-first; quota 429 path tested for the provider and the resume route (jobs route: Partner B follow-up)
- [ ] QA-1 fix: Partner B decision
- [x] Resume proposals opt-in, test-first, with injection-fixture UI test (partial mitigation; **Partner B to confirm**)
- [x] Unsaved skill-edit / evidence / new-skill drafts and failed saves guarded on internal navigation, test-first, E2E (Back/Forward and Sign out not covered)
- [ ] Prompt-injection residual risk decision for the live provider: both partners
- [ ] Partner B: reconcile with your unpublished local `0596595` (failed-save draft protection) before pushing it

## Test evidence

**Final REVISE pass** (local Windows, code at `e722136`; raw output in `evidence/p3/final-revise/`):

- lint ✔, typecheck ✔, build ✔, secret scan 768 files clean ✔, Prettier on changed code ✔
- Vitest without `scripts/cli.test.mjs`: 765/765, **95.11 % lines**, 92.99 % statements.
- Playwright: 30/31. `job-gap-analysis.spec.ts:11` fails again in the full local run (pre-existing, Partner B's spec). The new profile E2E test and the updated resume-import E2E test pass.

**Earlier final-delivery gates** (local Windows, `adf036f`; raw output in `evidence/p3/final-delivery/`):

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

- `/review-pr` V3 on `origin/main...p3/21-final-delivery` @ `93ef496`: both agents "approve with changes" → `evidence/p3/reviews/pr-final-delivery-{summary,resolutions}.md`.
- REVISE-pass review on `db3bf85...07a227c`: both agents "approve with changes" → `evidence/p3/reviews/final-revise-*.md`.
- Both runs were started from the writing session; only the reviewer agents had separate contexts.

## Human review

Partner B: C.L.E.A.R. review required. In particular, check:
- the shared-contract doc edits (`api-contracts.md`, `database-schema.md`) and QA-1;
- the opt-in resume change and the updated `docs/security.md` risk row;
- the profile navigation guard against your unpublished local commit `0596595`;
- `useProfile()` now returning `unsaved`. Gap Analysis uses the hook read-only, so nothing changes there.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
