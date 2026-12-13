# T8 — Independent AI review (release readiness, local issue #8)

- **Reviewer:** a separate Claude Code sub-agent with a fresh context and read-only access. The writing session started it on 2026-12-13 with the T8 spec, the project rules, and the diff `git diff p3/6-experiences-projects...HEAD` in `E:\career-center-wt\release-readiness`.
- **Commit reviewed:** `d0601d3` (branch `p3/8-release-readiness`).
- **Format:** the review is reproduced verbatim below. Our resolution of each finding is in the table at the end.
- **Not a human review:** this does not replace the other partner's human review.

---

**Summary:** T8 is sound. The `/auth/confirm` route has no open redirect, fails closed, and attaches session cookies to the redirect in Next 16. The RLS script's logic is correct. There are no blockers; the findings are minor test gaps and doc accuracy (preview deployments vs `{{ .SiteURL }}`). I did not run any tests, typecheck, lint or E2E. The pass counts below are quoted from the evidence files, not observed.

**Blockers:** none.

### Acceptance criteria

| AC | Verdict | Notes |
| --- | --- | --- |
| AC1 Valid link → `verifyOtp({type, token_hash})` → safe `next` | Met | The route test asserts the exact call shape, 303 and Location. `type=signup` is covered only in the parser test, not through the route. |
| AC2 Invalid/expired/malformed → `/login?error=confirm`; malformed never reaches Supabase | Met | The parser runs before the client is created. Error results, thrown errors and 4 malformed queries are tested. |
| AC3 Off-site `next` → `/profile` | Met | `safeNextPath` rejects `//`, `/\`, absolute URLs and control characters. Location is always an absolute same-origin URL (`new URL(path, request.url)`). Even `/..//evil.example` resolves to `http://host//evil.example`, which is same-origin. |
| AC4 Memory backend never calls Supabase | Met | Tested. |
| AC5 Fixed login notice; `error` never rendered | Met | Allowlist with `Object.hasOwn`, so `__proto__`/`constructor` are not looked up. Tested with an HTML payload. |
| AC6 `/auth/confirm` public | Met | Not in `PRIVATE_PREFIXES`; proxy test added. That test passed at RED too, so it pins existing behavior rather than proving new code (see E3). |
| AC7 Unit/route/component tests; full validation passes | Partly evidenced | `02-green.txt` records vitest only (29 files / 351 tests). No typecheck, lint or E2E output is saved for T8 (E4). |

### Security criteria
- SA1: n/a. No user id is read from input; identity comes from Supabase's `verifyOtp`.
- SA2: `rls_isolation_history.sql` covers read, update, delete, cross-user insert and anon for experiences/projects. It has not been run (the file says so).
- SA3: the token hash is limited to 1–512 chars of `[A-Za-z0-9_-]`, `type` is allowlisted, and `next` is sanitized.
- SA4/SA5/SA8: n/a. No new dependencies.
- SA6: no secrets in the code or docs. The compare URLs contain only the repo owner's GitHub handle.
- SA7: every failure redirects to a fixed notice. The server log records only `error.name`, not the message or token.

## C — Context
- **C1 (Nit)** `src/app/auth/confirm/route.ts:20`: `resolveBackend()` runs outside the `try`.
  - Scenario: a misconfigured `CAREER_CENTER_BACKEND`, or the memory backend refused in production. The route throws and the user gets Next's generic 500 page instead of `/login?error=confirm`. Nothing leaks in production, so this is a consistency point only.
  - Fix (optional): move the call inside the `try`.
- Otherwise no findings. The parser is pure, under `src/lib`, returns `Result`, and reuses `safeNextPath` and `createSupabaseServerClient`.

## L — Logic
- **Session cookies on the redirect: no finding.** `createSupabaseServerClient.setAll` writes through `cookies()`. In this Next version, `AppRouteRouteModule.finalizeResponse` (`node_modules/next/dist/server/route-modules/app-route/module.js:~301`) calls `appendMutableCookies` on whatever `Response` the handler returns, including `NextResponse.redirect`. The cookies are therefore attached, and cookies the handler sets itself take precedence.
- **Type rejection: no finding.** The documented template sends `type=email`, which is accepted. The other types are only for flows the app lacks. `pkce_`-prefixed token hashes match the regex.
- **Caching: no finding.** The handler reads `request.url` and cookies and `cacheComponents` is not enabled, so it is dynamic. `private, no-store` is set on every branch.
- **L1 (Minor)** `src/app/login/LoginForm.tsx:91`: `{(error ?? notice) && …}` shows the confirm notice again whenever `error` is null.
  - Scenario: a user arrives with `?error=confirm`, a sign-in attempt fails, then `error` is cleared on retry. The "confirmation link is invalid" alert comes back and stays on screen during later attempts.
  - Fix: drop the notice after the first submit, e.g. `const [showNotice, setShowNotice] = useState(!!notice)` and clear it in the submit handler.

## E — Evidence
- RED→GREEN integrity confirmed: `git diff --stat dacae98 6a0b403` touches only `route.ts`, `LoginForm.tsx`, `page.tsx`, `emailConfirm.ts` and `02-green.txt`. No test file changed. The RED failures are for the intended reasons (missing module, missing notice).
- **E1 (Minor)** `src/app/auth/confirm/confirm.test.ts`: no test that session cookies reach the response. The mocked `verifyOtp` never calls `setAll`, and calling `GET` directly bypasses `finalizeResponse`.
  - Scenario: a regression, such as building the client from a different cookie store, would pass every unit test.
  - Fix: accept this, and rely on the manual check in `production-setup.md` §3.8. Optionally have the mock write to `cookieJar` and assert that the jar was written.
- **E2 (Minor)** `confirm.test.ts:43`: `Cache-Control: no-store` is asserted only on the success path, although the spec requires it on every response.
  - Fix: assert it in the failure and memory-backend tests.
- **E3 (Nit)** `src/proxy.test.ts:33`: the `/auth/confirm` public-path case passed at RED. It is a characterization test, which is fine, but the PR should not count it as RED evidence.
- **E4 (Minor)** `evidence/p3/tdd/T8/`: the spec requires "full validation passes", but `npm run typecheck`, `npm run lint` and `npm run test:e2e` output is not saved, and there is no `03-refactor.txt` or a note that refactor was skipped.
  - Fix: save the validation output before opening the PR.

## A — Architecture
No findings. No new dependencies, the route is thin, and the ESLint ignore list adds only generated folders.

## R — Risk
- **RLS script (`supabase/tests/rls_isolation_history.sql`): logic checks out.**
  - An RLS WITH CHECK failure and anon on revoked tables both raise SQLSTATE 42501 (`insufficient_privilege`), which matches the handlers.
  - The `raise exception 'FAIL…'` inside each inner block is P0001. The handlers catch only `check_violation` or `insufficient_privilege`, so they cannot swallow a FAIL.
  - Postgres evaluates the RLS insert check before NOT NULL/CHECK constraints, so Bob's planted inserts fail on RLS as intended. Alice's CHECK-violation inserts pass RLS because `user_id` defaults to `auth.uid()`, so they reach the constraint.
  - The script does not count rows affected by Bob's update/delete. The later Alice re-check still catches both, because `is distinct from` treats a deleted row (NULL) as a FAIL.
  - The column names match 0001.
  - Remaining risk: it has never been run, as the file states.
- **R1 (Minor, doc accuracy)** `docs/production-setup.md` §0 and §1.4, step 8 of §3:
  - The template uses `{{ .SiteURL }}`, and `signUp` in `src/app/api/auth/login/route.ts:29` passes no `emailRedirectTo`. So the confirmation link always goes to the configured Site URL, never to the preview deployment that §0 says to verify on.
  - Scenario: the Site URL is the production URL, which is not deployed or is still `main` without `/auth/confirm`. Step 8 on a preview then fails, or signs the user in on a different origin.
  - The "Redirect URLs" pattern does not help: this template does not use it.
  - Fix: tell the user to set the Site URL to the deployment being verified during the preview check, or to verify step 8 after production is deployed. Alternatively, pass `emailRedirectTo` and use `{{ .RedirectTo }}`, which would need a route change and validation.
- **R2 (Nit)** `docs/release-checklist.md:17-18`: "p3/4 is ahead of GitHub by 11 commits" and "already up to date" are point-in-time claims this review could not verify.
  - Fix: label them with a date or tell the user to check with `git status -sb`.
- Migration order (0001, then 0002), the three RLS scripts, "no secrets", and "Claude must not invent results" are stated correctly. The template link format matches Supabase's server-side token-hash pattern (`/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=…`).

---

## Resolution (writer)

Fixes are in the commit that follows this review. Before/after runs are in `evidence/p3/tdd/T8/04-after-review-fixes.txt`: 2 new tests failed before for the intended reason, and 356 tests passed after. The full validation is in `05-validation.txt`.

| # | Severity | Resolution |
| --- | --- | --- |
| C1 | Nit | **Fixed.** `resolveBackend()` now runs inside the `try`, so a misconfigured backend redirects to the notice. Covered by a new test. |
| L1 | Minor | **Fixed.** The notice shows only until the first submit (`showNotice` state). A new `LoginForm.test.tsx` covers fail, then retry. |
| E1 | Minor | **Fixed** with a new `confirm-cookies.test.ts`. It uses the real `createSupabaseServerClient` with only `@supabase/ssr` mocked, and asserts that the cookie `verifyOtp` sets reaches the request cookie store. Attaching those cookies to the redirect is Next's job (`finalizeResponse`). The manual check in `production-setup.md` §3.8 still covers that end to end. |
| E2 | Minor | **Fixed.** `no-store` is now asserted for the failure, malformed-link and memory-backend paths. `type=signup` is now also tested through the route (AC1 note). |
| E3 | Nit | **Accepted.** The PR draft does not count the `/auth/confirm` proxy case as RED evidence; it is a characterization test. |
| E4 | Minor | **Fixed.** The full validation (typecheck, lint, coverage, E2E, build) is saved as `05-validation.txt`. No production refactor was needed after GREEN, so there is no `03-refactor.txt` and no refactor commit. The evidence README and the PR draft say so. |
| R1 | Minor | **Fixed** in `production-setup.md` §1.4 and §3.8. The link uses the Site URL, so set the Site URL to the deployment under test. `emailRedirectTo` was not added, to keep the change small. |
| R2 | Nit | **Fixed.** `release-checklist.md` dates the branch-state claims and tells the user to check with `git fetch && git status -sb`. |

