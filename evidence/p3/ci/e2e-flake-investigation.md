# E2E flakiness investigation (2026-12-13)

Status: **partly investigated, cause not proven, not resolved.**

## Observations (all real runs; raw output in the two result files here)

1. Dev-server loop (`npm run test:e2e` style, `next dev` on :3100, memory backend, fake LLM),
   10 full runs of the 15 specs on `p3/11-jd-extraction` @ 9ded9f2:
   **9 runs 15/15 passed, 1 run failed** (`e2e/jobs.spec.ts:9 add, reload, edit, and delete a
   target job`: `getByRole('listitem', { name: 'Senior Frontend Engineer' })` not visible within
   the 5 s expect timeout after "Save changes"). Summary: `e2e-flake-dev-loop-results.txt`.
2. Earlier, before a one-line locator fix: Partner A's `e2e/profile.spec.ts` "removing the last
   evidence…" failed in about 3 of 6 runs because a bare `getByRole("status")` also matched
   Next's dev "Compiling…" indicator (role `status`). Fixed in #11 by filtering on text. One
   later failure after that fix was not diagnosed.
3. Hypothesis (untested): in `next dev`, the first request to a route (for example
   `PATCH /api/jobs/[id]`) compiles it on demand; under parallel workers this can exceed the
   5 s expect timeout.

## Attempt to test the hypothesis against a production build

Ran `next start -p 3100` (with `CAREER_CENTER_BACKEND=memory LLM_PROVIDER=fake
CAREER_CENTER_ALLOW_TEST_BACKENDS=1`) and the full suite 10 times, a fresh server per run.
(A first attempt reused one server for all runs; that was invalid because the memory backend is
process-global and state leaked between runs. Its output was discarded.)

Result: **every run failed the same 3 of 15 tests** (`auth.spec.ts:4`, `auth.spec.ts:49`,
`resume-import.spec.ts:5`): the signed-in header, "Sign out" button and nav links never appear
after dev sign-in. File: `e2e-flake-prod-loop-results.txt`.

Probable (not verified) reason: `src/app/api/auth/login/route.ts:21` sets the session cookie
with `secure: process.env.NODE_ENV === "production"`, which a plain-http test run may not
carry. I did not confirm this. Consequence: the production-build run **cannot discriminate**
the hypothesis, because it fails for a different, deterministic reason. The flake hypothesis
stays unproven.

## Unresolved

- Dev-server E2E failed once in 10 clean runs (1 of ~150 test executions); cause unknown.
- Production-build E2E is not usable as a CI alternative without changing the dev-login cookie
  (Partner A's code) or serving over https.

## Options for Partner A / the user (none applied)

- Raise the expect timeout (e.g. 10 s) or add a route warm-up step in `playwright.config.ts`
  (config file is shared; needs A's agreement).
- Add `retries: 1` in CI (`playwright.config.ts` has no `retries` setting today) and treat a
  pass-on-retry as flaky, visible in the report.
- Make the dev-login cookie `secure` only when the request is https, then run E2E on a
  production build.
