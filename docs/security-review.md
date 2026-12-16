# Security review: Partner A scope (2026-12-13)

**Scope:**
- auth and sign-in
- Career Profile
- AI Resume Import
- Adaptive Interview (T6)
- Experience & Projects (T7)
- email confirmation (T8)

**Branch:** `p3/8-release-readiness`, which contains everything above.

**Method:**
- Claude Code (Partner A's session) read the code and ran the checks below.
- Independent AI reviews of each feature are in `evidence/p3/reviews/`.

**This is not a human security review.** Partner B's security sub-agent and gates (#16, #17) and the human PR reviews are still to come.

Criteria: `security.md` SA1–SA8 and the OWASP mapping there.

## 1. Authorization and identity (SA1, OWASP A01/A07)

| Check | Result |
| --- | --- |
| Every data route handler resolves the user on the server | ✅ |
| Body or query `userId`s are ignored | ✅ Tests send `id` / `userId` in bodies for profile, resume import, interview and history. |
| Unauthenticated API calls | ✅ `401` JSON (`withUser`). Tested for every endpoint, plus `e2e/auth.spec.ts`. |
| Private pages | ✅ `src/proxy.ts` redirects signed-out visitors (`/profile`, `/experience`, `/gap-analysis`, `/resume-import`, `/interview`). Tested in `proxy.test.ts`. |
| Server-side session check (Supabase) | ✅ `auth.getClaims()` (signature verified), never `getSession()`. Mocked tests in `supabase-paths.test.ts`. **Not yet run against a real project (#5).** |
| Open redirect | ✅ `safeNextPath` for `?next=` on `/login`, `/signup` and `/auth/confirm`. Off-site values fall back to `/profile` (unit + route tests). |
| Email confirmation (`/auth/confirm`, T8) | ✅ Only `type=email\|signup` and a strictly-shaped `token_hash` reach `verifyOtp`. Every failure goes to a fixed `/login` notice, and the query value is never rendered. Responses are `no-store`. Mocked tests only. |

The route-handler audit (2026-12-13, `find src/app -name route.ts`) found:
- Every data route uses `withUser`, directly or through `recordRoutes`.
- `auth/login`, `auth/logout` and `auth/confirm` are public by design.

## 2. User isolation (SA2)

| Data | App-level test (user B vs user A) | Database (RLS) |
| --- | --- | --- |
| Profile (skills, evidence) | Route tests plus E2E with two users (`e2e/auth.spec.ts`) | `0001_profile`, `rls_isolation.sql` |
| Resume import accept | Route tests (writes only the signed-in user's profile) | Same tables |
| Interview answers | Route test: list/answer/decide → 404 for others' ids | `0002_interview`, `rls_isolation_interview.sql` |
| Experiences / projects | Route test: list/PUT/DELETE → 404 for others' ids | `0001_profile`, `rls_isolation_history.sql` (new in T8) |

How the database side works:
- **Policies:** every table has RLS with `(select auth.uid()) = user_id` for select/insert/update/delete.
- **Roles:** `anon` is revoked.
- **Defaults:** `user_id` defaults to `auth.uid()`, and the repositories never send it.
- **Ids:** other users' ids look the same as missing ones (404, OWASP A01).

**Open:**
- None of the three RLS scripts has been run, because there is no Supabase project yet. This is the first step of `production-setup.md` §1.3.
- Until then, database-level isolation is designed but not verified.

## 3. Input validation (SA3, OWASP A03)

- Every request body is read with `readJson(request, maxBytes)`:
  - content type checked
  - size limits: 4 KB auth/questions, 32 KB history, larger for profile and resume text up to 50,000 characters
- Bodies then pass a pure validator that returns field messages.
- The database repeats the main limits as CHECK constraints:
  - lengths
  - http(s)-only URLs
  - end date ≥ start date
  - interview choices and proposals
- URLs are stored and never fetched on the server (OWASP A10).
- Links render with `rel="noopener noreferrer"`.
- The codebase has no `dangerouslySetInnerHTML`, and React escapes all text.

## 4. AI boundary and prompt injection (SA4, SA5)

Controls in place (tests: `src/lib/resumeImport.test.ts`, `src/app/api/resume-import/resume-import.test.ts`):
- **Wrapped as data:** the resume is wrapped in `<resume>…</resume>` with a system instruction that its content is data. A closing tag planted in the resume is neutralized (`INJECTION_RESUME` fixture).
- **Output validation:**
  - Model output is parsed and validated by `validateExtraction`.
  - Invalid output returns `502` and nothing changes.
  - `confirmed-gap` from the model is always rejected.
  - `demonstrated` needs a verbatim quote from the resume that is long enough and mentions the skill.
- **User confirmation:** nothing is saved until the user ticks items, and the accept route validates again.
- **The interview uses no LLM.** `confirmed-gap` there comes only from the user's own "I don't have this skill", and only after Accept.
- **No silent fallback:** production can never use the fake model. The fake is refused when `VERCEL`, `VERCEL_ENV` or `NODE_ENV=production` is set. The real provider is a fail-closed stub (`503`) until the user approves the SDK and paid use.

**Open (must be closed before the real provider is enabled):**
- **Planted quote:** a sentence planted in the resume that the model quotes *is* verbatim in the user's own document. So it can pass the `demonstrated` quote check. Resume proposals were pre-selected until the final REVISE pass (2026-12-15); they now start unselected, so the user must tick a planted claim deliberately. That reduces one-click acceptance but does not detect planted text (final-delivery review S1). Options are in `production-setup.md` §5.
- **No rate limit or quota** on `POST /api/resume-import/extract` (§4.3).

## 5. Secrets and personal data (SA6)

Checks run on 2026-12-13:
- `.env*` files: only `.env.example` (names only) is tracked.
- A scan of tracked files for key patterns (Anthropic, Supabase secret / service-role, JWTs, private keys) found no matches outside docs, tests and hooks.
- Server-only keys never use `NEXT_PUBLIC_`.
- The publishable Supabase key is public by design, and RLS protects the data.

Protections in the workflow:
- Hooks block writes to `.env*` and staged secrets in commits. These are accident guards (`claude-workflow.md`).
- Evidence files were scanned for the user's email, name and home path before each commit. Transcripts are redacted.
- Test data is fictional (Alex Rivera, Example Corp).

## 6. Errors and logging (SA7, OWASP A09)

- Clients see generic messages.
- Supabase repository errors carry only the Postgres error code.
- Unexpected errors return `500` and are logged on the server without resume text or secrets.
- `/auth/confirm` logs only the error's name.

## 7. Dependencies (SA8, OWASP A06)

- Partner A's P3 work added no new dependencies.
- `@anthropic-ai/sdk` is **not** installed and is pending the user's approval.
- `npm audit` on 2026-12-13 (`p3/8-release-readiness`): **found 0 vulnerabilities**.
- An `npm audit` gate in CI is Partner B's (#16).

## 8. Accepted risks

| Risk | Why accepted |
| --- | --- |
| Profile last-write-wins (D4) | Single user, single device. |
| Soft 100-item cap on experiences/projects (T7 L2) | One user's browser is the only caller. |
| Stored DB rows are cast, not validated again (T7 A1) | The DB CHECK constraints mirror the validators. |
| Login brute force | Supabase Auth applies its own rate limits; the app adds none. Revisit if needed. |

## 9. What has to happen before a real release

1. Run `production-setup.md` §1–§3, including all three RLS scripts and the two-browser checks.
2. Partner B's CI gates (#16) and security sub-agent review (#17).
3. Human C.L.E.A.R. reviews of every PR by the other partner.
4. Before enabling AI: the dependency and cost approval, rate limiting, and a decision on the planted-quote limitation.
