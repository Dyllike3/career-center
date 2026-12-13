## Summary
Closes #8 (local issue #8, release readiness, task T8). Partner A. Built by Claude Code in Partner A's session after the user approved autonomous completion. This was not a skill run.

What it adds:
- **`/auth/confirm`**: the Supabase email-confirmation callback (TDD).
  - The link is validated by a pure parser: only `type=email|signup`, and a strictly shaped `token_hash`.
  - The handler calls `verifyOtp` and redirects to a safe `next`.
  - Every failure lands on a fixed notice on `/login`. Responses are never cached.
  - Supabase "Confirm email" can now stay on.
- **Production readiness docs:**
  - `production-setup.md`: both migrations, all three RLS scripts, the email template, verification steps for every Partner A feature, and the user's manual actions (§6).
  - `release-checklist.md`: what to publish, plus stacked compare links.
- **New RLS script** `supabase/tests/rls_isolation_history.sql` for experiences and projects (written, not run: there is no project yet).
- **Audit docs:**
  - `security-review.md` (authorization, isolation, prompt injection, secrets, `npm audit`)
  - `demo-outline.md`
  - P3 checklist update
  - Partner B integration notes
  - auto-memory recall evidence
- **Housekeeping:**
  - ESLint ignores generated report folders.
  - One E2E race in `profile.spec.ts` is fixed (wait for the save before reloading).

Head → base: `p3/8-release-readiness` → `p3/6-experiences-projects` (stacked; merge with a merge commit, never squash). This is the top of Partner A's stack.

## Shared contracts
- `src/lib/contracts.ts`: **unchanged.** There are no API changes under `/api`.
- The `LoginForm` component gained an optional `notice` prop.

## Acceptance criteria (docs/tasks/T8-release-readiness.md)
- [x] 1 valid link → `verifyOtp({ type, token_hash })` → safe `next`
- [x] 2 invalid / expired / malformed → `/login?error=confirm`; malformed links never reach Supabase
- [x] 3 off-site `next` → `/profile`
- [x] 4 the memory backend never calls Supabase
- [x] 5 fixed notice text; the `error` value is never rendered
- [x] 6 `/auth/confirm` is public
  - The proxy test case already passed at RED. It is a characterization test and is not counted as RED evidence (review E3).
- [x] 7 tests at each level; full validation passes

## Test evidence
- RED `dacae98`: missing modules, plus 1 failing assertion. See `evidence/p3/tdd/T8/01-red.txt`.
- GREEN `6a0b403`: 351 tests. See `02-green.txt`.
- **No refactor commit.** Nothing in the new code needed refactoring after GREEN, so none is claimed.
- Review fixes `3bb545a`: 2 new tests failed before; 356 tests pass after. See `04-after-review-fixes.txt`.
  - This commit also, by mistake, includes the new docs `security-review.md` and `demo-outline.md`.
  - They were untracked when `git add -A` ran. History is not rewritten.
- First validation at `3bb545a`: E2E failed in `profile.spec.ts`; the reload aborted a save. Kept as `validation-3bb545a-e2e-failed.txt`. Fixed in `0bd1612` (test-only).
- Final validation at `0bd1612` (`05-validation.txt`):
  - typecheck ✓, lint ✓
  - 356 tests; coverage 91.27 % statements / 93.35 % lines
  - 11 E2E ✓
  - build ✓
- No browser check of `/auth/confirm`: it needs a real Supabase project and an email. The manual check is `production-setup.md` §3.8.

## Security checklist (docs/security.md)
- [x] SA1: no user id from input (identity comes from Supabase's `verifyOtp`)
- [x] SA2: isolation scripts for every table; not run yet (#5)
- [x] SA3: strict parser, allowlisted type, `safeNextPath`
- [ ] SA4: n/a
- [ ] SA5: n/a
- [x] SA6: no secrets; the docs say where keys go, never their values
- [x] SA7: fixed notice; the server logs the error name only
- [x] SA8: no new dependencies; `npm audit` 0 vulnerabilities

## AI disclosure
- **Estimated AI contribution:** __ % (author to fill in)
- **AI tools:** Claude Code (Claude Opus 5.5); sub-agents: 1 independent reviewer (fresh context)
- **Human review by the author:** __ (author to fill in: what you read and ran)

## Writer/Reviewer workflow (docs/conventions.md)
- [x] WRITE: Claude Code session for Partner A
- [x] REVIEW: independent AI review (separate context, C.L.E.A.R.). See `evidence/p3/reviews/T8-ai-review.md`.
- [x] REVISE: every finding fixed or accepted (table below)
- [ ] HUMAN REVIEW: by Partner B (required)

### AI review findings and resolutions
No blockers. Full text: `evidence/p3/reviews/T8-ai-review.md`.

| # | Finding | Resolution |
| --- | --- | --- |
| C1 | A misconfigured backend produced a 500 page | Fixed (inside `try`; test) |
| L1 | Notice came back after a failed sign-in | Fixed (shown until first submit; test) |
| E1 | No test that session cookies reach the response | Fixed (real server client, mocked `@supabase/ssr`) |
| E2 | `no-store` asserted only on success | Fixed (all paths; also `type=signup` through the route) |
| E3 | Proxy case passed at RED | Accepted (characterization test, stated above) |
| E4 | Validation output not saved | Fixed (`05-validation.txt`) |
| R1 | The confirmation link uses the Site URL, so previews need it set | Fixed in `production-setup.md` §1.4 / §3.8 |
| R2 | Branch-state claims not dated | Fixed |

## Human review (other partner)
<!-- Partner B: post a review comment with C / L / E / A / R headings (docs/conventions.md#clear-reviews) and a verdict. -->

🤖 Generated with [Claude Code](https://claude.com/claude-code)
