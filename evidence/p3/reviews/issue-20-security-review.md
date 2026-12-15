# Issue #20 (p3/20-qa-fixes) — independent AI security review

AI review (not a human review). A separate sub-agent context (following
`.claude/agents/security-reviewer.md`, read-only) reviewed
`git diff 7caa918..HEAD -- src e2e` at `47563ba` against SA1–SA8 and scanned the
new evidence files for privacy leaks. Its report, as returned (condensed only
in formatting):

**Ran:** `npx vitest run` on signup-errors, careerHistory route, gap-analysis page, profile, profileInput,
safeRedirect tests → 6 files, 128 tests passed.

## Findings

- **S1 — should-fix (medium), account enumeration via response body.** `src/app/api/auth/login/route.ts`:
  an already-registered address returns `{ user: null, needsConfirmation: true }`, a real new unconfirmed signup
  returns `{ user: { id, email }, needsConfirmation: true }`. Same UI, distinguishable raw JSON. The test only
  compared status. Impact limited: the pretend path mainly fires with email confirmation off. Fix: `user: null`
  whenever `needsConfirmation`; assert body equality.
- **S2 — nit, rate-limit signal.** `over_email_send_rate_limit` (429) only appears when mail is actually sent; a weak
  condition signal. Accept and document.
- **S3 — nit, earlier accounts' roles readable in a shared browser.** Cross-account leakage through the UI is fixed
  (key from session `/api/me`, null key reads/writes nothing, v1 key deleted). Remaining: role stays in localStorage
  after sign-out, key contains the user UUID. Fix: clear `career-center:target-role:v2:*` on sign-out; document.
- **S4 — nit, profile save and link update not atomic.** Integrity only; failure caught and logged; isolation is
  fine (session user, `user_id` filters, Alice/Bob test); logging is fine (repo errors reduced to codes). Optional RPC later.
- **S5 — info, evidence names the Vercel deployment and team slug** (`evidence/p3/deploy/qa/README.md:12`,
  `logs/http-probe.txt`, `logs/playwright-mcp-calls.md:3`). Behind Vercel SSO; no credentials. Accept or replace.
- **S6 — info, local Windows user-profile path** in `evidence/p3/qa-fixes/validation/test-coverage.txt` and
  `evidence/p3/tdd/issue-19-login-redirect/03-validation.txt` (EPERM lines). Username only. Optional redaction.

Checked with no issues: `isHttpUrl` (rejects `javascript:`, `data:`, `http:evil.com`; length checked first; same
function client and server); `postLoginPath` only narrows `safeNextPath`; `redirectIfSignedIn` logs `error.message`
only; interview page reads its own profile through `withUser`, rendered via JSX; signup logs the error code only
(tested), provider text never reaches the client (tested).

## SA1–SA8

| SA | Result | Reason |
| --- | --- | --- |
| SA1 | PASS | Profile PUT, `followSkillRenames`, `/api/me` take `user` from `withUser`; body `userId` ignored; storage key id from `/api/me` |
| SA2 | PASS (Supabase RLS unverified) | User-scoped repo calls; Alice/Bob route test for PROF-3; E2E + page test for PRIV-1; no new tables |
| SA3 | PASS | Shared `profileRules` limits; body caps unchanged |
| SA4 | N/A (PASS) | Interview change only explains no-op proposals; Accept/Reject still explicit |
| SA5 | N/A | No prompt changes |
| SA6 | PASS | No keys/tokens in code diff or text evidence |
| SA7 | PASS | Fixed signup strings; provider text not echoed (tested); logs codes / sanitized repo errors |
| SA8 | N/A | No `package.json` change; no new third-party imports |

## Evidence privacy scan
- All 41 non-PNG new evidence files: no emails other than `@example.*`; no JWTs, Supabase/Anthropic keys,
  `service_role`, bearer headers, cookies, auth tokens, `_vercel_jwt`, `password=`; every `x-vercel-id` is
  `[REDACTED_REQUEST_ID]`; `token_hash=x` in issue-19 RED output is a unit-test fixture; SSO nonces `<redacted>`;
  `[REDACTED_EMAIL]` placeholders as expected.
- Screenshots opened: 03, 04, 05, 10, 17, 23. Account email covered by a black `[REDACTED_EMAIL]` box on 04, 05,
  10, 17, 23; 03 shows a fictional `@example.com` address; password fields masked or empty; no tokens or
  token-bearing URLs; profile content is fictional `[QA-TEST]` data. **No personal email or credential visible.**

## Not verified
The other 17 screenshots; real Supabase signup codes and RLS on `projects`; live Vercel; Playwright; full unit
suite; `npm audit`; history before `7caa918`.

**Verdict: approve with changes** — fix S1; S2–S6 optional.

Resolutions: see `issue-20-resolutions.md`.
