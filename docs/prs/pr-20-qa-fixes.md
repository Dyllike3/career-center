## Summary

Fixes the bugs found by the live QA of the staging deployment (`p3/8-release-readiness`,
commit `04ab7e2`) and brings in the T9 login-redirect fix. Local issue #20 (there is
no GitHub issue yet). Base: `p3/ab-integration` at `7caa918` (the head of PR #24).

QA report (sanitized): `evidence/p3/deploy/qa/README.md`. The original results are
unchanged; the "Fix status on `p3/20-qa-fixes`" section maps each bug to its fix,
regression test and commits.

## Acceptance criteria

- [x] **PROF-1 (P1):** evidence links may be empty or http(s). Malformed links and unsafe schemes are refused on the item, in the browser, with the server's message. Unrelated saves are not blocked, unsaved input is kept, and the page warns before you leave with unsaved changes. Client and server share one rule set, including the 200-skill and 50-evidence limits (review R3).
- [x] **PRIV-1:** the Gap Analysis target role is per signed-in account (key from the session via `/api/me`), and the old shared key is discarded. Covered by two fictional accounts in one browser (unit and E2E).
- [x] **Auth:** T9 merged: full-document redirect after sign-in, safe `next`, and signed-in visitors leave `/login` and `/signup` (AUTH-2). Signup errors are actionable (weak password, unusable email, rate limit, signups disabled) without exposing provider text. An already-registered address gets the same status and body as a new unconfirmed signup.
- [x] **PROF-2:** a confirmation names the item before removing a skill (with its evidence count), an experience, or a project.
- [x] **PROF-3:** project→skill links follow a skill rename (by skill id), for the signed-in user only, with no schema change.
- [x] **UI-1:** header nav wraps at 375 px. **A11Y-1:** field errors are tied to their inputs. **A11Y-2:** buttons read "Accept {skill}" / "Reject {skill}". **A11Y-3:** `<main>` added on `/profile`, `/gap-analysis`, `/login` and `/signup`. **INT-1:** a no-op proposal says so.
- [ ] Not in this PR: QA-1 (Vercel Deployment Protection) and the Supabase Site URL (confirmation link → localhost) are project settings. Also not here: live re-test on Vercel, the production AI provider, UI-2 (collapsible evidence forms), and `<main>` on the Partner B pages `/jobs`, `/portfolio`, `/planner` and `/applications`.

## Test evidence

Final run at `21732a1` (`evidence/p3/qa-fixes/validation/`):

- **typecheck:** pass.
- **lint:** pass.
- **format:** no new unformatted files. 12 changed files were already unformatted at `7caa918`, and their formatting was left as is (`format.txt`). `npm run format:check:changed` cannot spawn `npx` on Windows, so the check was run by hand.
- **unit/integration:** `npm test` gives 727 passed, 4 failed. All 4 failures are in `scripts/cli.test.mjs` (Windows symlink `EPERM`) and also fail on the base.
- **coverage:** without that file, 722/722 passed; 92.9 % statements, 95.0 % lines.
- **e2e:** 29 passed, 1 failed. The failure is `e2e/job-gap-analysis.spec.ts` (PR #18). It also fails 2 runs out of 2 on the untouched base `7caa918` under the full suite, and passes 8/8 when run alone. The spec navigates away right after adding a skill without waiting for the save (`e2e-baseline-7caa918-run*.txt`, `e2e-job-gap-repeat8.txt`). It was not changed here.
- **build:** pass.
- **TDD (RED → GREEN):**

  | Fix | RED | GREEN | Other |
  | --- | --- | --- | --- |
  | PROF-1 | `063b7bf` | `d69c883` | REFACTOR `9aefb8f`; E2E `18bbb7c`; R3 `1cc1bd3` → `69938b8` |
  | PRIV-1 | `e02cce4` | `40f6cae` | |
  | AUTH-1 | `10f81e7` | `ceea91f` | S1/R4 `e7bb47c` → `b2bf4c7` |
  | PROF-2 | `93eac52` | `fbcb9f5` | |
  | PROF-3 | `438c877` | `bfb127e` | |
  | A11Y/UI/INT | `55c6bea` | `2e4e931` | |
  | T9 | `02684a7` | `b28332c` | merged in `a687729` |

  Evidence: `evidence/p3/tdd/issue-20-*/`, `evidence/p3/tdd/issue-19-login-redirect/`.

## Security checklist (docs/security.md)
- [x] SA1 · [x] SA2 (route-level Alice/Bob test for PROF-3; two-account test for PRIV-1; no new tables) · [x] SA3 · [x] SA4 (n/a) · [x] SA5 (n/a) · [x] SA6 · [x] SA7 · [x] SA8 (no new dependencies)

Notes:
- With Supabase "Confirm email" turned **off**, new and existing addresses would still be distinguishable at signup, so keep it on.
- Each account's target role stays in that browser's storage after sign-out. It is not shown to other accounts. Server-side storage is the follow-up.

## AI disclosure
- **% AI-generated (estimate):** about 95 % (provisional; the author confirms the final figure).
- **AI tools:** Claude Code (Claude Opus 5.5).
  - Sub-agents: an independent C.L.E.A.R. reviewer and a security reviewer (separate contexts, following `.claude/agents/pr-reviewer.md` and `security-reviewer.md`), and web-fetch agents to read the public PR pages.
  - MCP: Playwright MCP for the live QA run.
- **Human work by the author (Partner A):**
  - Personally tested the staging deployment before the QA run. They registered, clicked the confirmation email (it redirected to localhost), signed in with real Supabase auth, and saw the header update while the page stayed on the login form, so they went to Profile by hand.
  - Signed in to Vercel for the automated run, directed it, and used its report to authorize these fixes and the privacy redaction.
  - Line-by-line source review and an independent test run by the author are **not** recorded. Partner B's review is required.
- **Security check:** user id from the session only; inputs validated with shared rules; no provider text or emails in responses or logs; evidence sanitized (`[REDACTED_EMAIL]`, `[REDACTED_PASSWORD]`, `[REDACTED_REQUEST_ID]`, `[REDACTED_USER]`).

## Writer/Reviewer workflow (docs/conventions.md)
- [x] WRITE: Claude Code session directed by Partner A.
- [x] REVIEW: `evidence/p3/reviews/issue-20-clear-review.md` and `issue-20-security-review.md`. Both verdicts were approve with changes, with no blocking finding.
- [x] REVISE: `evidence/p3/reviews/issue-20-resolutions.md`. R3 and R4/S1 were fixed test-first. R1, R5, R7, R8 and S6 were fixed. R6, S2, S3, S4 and S5 were documented or deferred with reasons.
- [ ] HUMAN REVIEW: **Partner B, required.** The PRIV-1 and A11Y-3 changes touch Partner B's `src/app/gap-analysis/page.tsx`, `src/lib/gapAnalysis.ts` and `src/app/useStoredString.ts`.

### AI review findings and resolutions
See `evidence/p3/reviews/issue-20-resolutions.md` (one row per finding).

Also disclosed: `1cc1bd3` ran Prettier on `src/lib/profile.test.ts`, which reflowed some existing lines (whitespace only).

## Human review (other partner)
Pending: Partner B, using the C.L.E.A.R. headings.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
