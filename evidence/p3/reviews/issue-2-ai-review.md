# Independent AI review — issue #2 (auth, isolation, server-persisted profile)

- **Reviewer:** a separate Claude Code sub-agent (general-purpose agent type,
  fresh context), started 2026-12-12 from the Partner A session.
- **Given:** only the repo path, the diff range `c99522e..ce43ad7`, and pointers to
  `docs/issue-plan.md` #2, `docs/security.md`, `docs/api-contracts.md`,
  `docs/database-schema.md`. It was told it did not write the code and to
  review only (no edits). It was **not** given the writer's conclusions.
- **This is an AI review. It does not replace Partner B's human review.**

The report below is copied verbatim from the reviewer's hand-back.

---

## Review of #2 (c99522e..ce43ad7): auth, user isolation, server-persisted profile

I checked my own runs: `npx vitest run` passed all 149 tests in 13 files, `npm run typecheck` is clean, and `npm run lint` shows 0 errors and 2 warnings, both in the gitignored `coverage/` folder. I did not run the e2e tests or the SQL. I edited no files.

### Findings

1. **Blocker (acceptance criterion not met): a failed save throws away the user's edit.** `src/app/profile/useProfile.ts:68-71`, `src/app/profile/page.tsx:47-52`, and the test at `src/app/profile/page.test.tsx:139-150`.
   - The criterion says a save failure "shows an error and keeps the user's edit visible". The code does the opposite. On failure it sets the profile back to `confirmed.current` and shows "Your last change was undone".
   - `submitSkill` also clears the name input as soon as the change passes local checks, before the server answers. So when a PUT fails, the new skill vanishes and the typed name is gone too.
   - The test asserts this opposite behaviour: Docker is expected to be absent.
   - Fix: on failure, keep the optimistic profile (or the unsaved form input), mark it unsaved and offer a retry. Otherwise get the criterion formally changed. Either way, update the test to match the criterion.

2. **Should-fix (correctness): some URLs pass the app's check but fail the database's, giving a 500 on Supabase.** `src/lib/profileInput.ts:32-39, 82-90` against `supabase/migrations/0001_profile.sql:31`.
   - `isHttpUrl` uses `new URL()`, which accepts `http:evil.com`, `http:/evil.com` and `https:\\x.com`. I confirmed this with node: all three give `protocol` `http:`/`https:`.
   - The original trimmed string is what gets stored. The database check `url ~* '^https?://'` rejects these, so the RPC raises and the user gets a generic 500 instead of a 400 with field messages.
   - The memory backend stores them without complaint, so the two backends behave differently.
   - Fix: also require `/^https?:\/\//i.test(trimmed)`, or store `url.href`. Add these strings to the URL test cases at `profileInput.test.ts:118`.

3. **Should-fix (database race): two saves at the same moment can merge profiles instead of replacing them.** `supabase/migrations/0001_profile.sql:123-149`.
   - Under READ COMMITTED, save T2 does its `delete ... where user_id = v_user` with a snapshot that cannot see T1's newly inserted rows. When T1 commits, T2's delete removes nothing new, then T2 inserts its own rows.
   - Two tabs, or a retry racing an in-flight request, can therefore leave the union of both profiles, or hit a primary-key or name-unique error (a 500).
   - The client-side queue only keeps one tab's saves in order.
   - Fix: add `perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));` at the start of the function, or lock the user's rows with `select ... for update` before deleting.

4. **Should-fix (security, login CSRF): the login route accepts JSON sent by a plain cross-site form.** `src/server/http.ts:25-35`, used by `src/app/api/auth/login/route.ts:8-13`.
   - `readJson` never checks `Content-Type`. A cross-site `<form enctype="text/plain" method="POST">` can send a body that parses as `{"email":"attacker@…","password":"…","mode":"signin","x":"="}`.
   - The response sets Supabase session cookies on a top-level navigation. The victim is then signed in as the attacker and may type career data into the attacker's account.
   - Logout has the same weakness (it can be triggered cross-site). PUT is safe because forms cannot send it.
   - Fix: in `readJson` or `withErrors`, reject a missing or non-`application/json` content type (that forces a CORS preflight). Optionally also check that `Origin` matches the host on POST/PUT.

5. **Should-fix (security): the dev session cookie can be forged, and one environment variable turns it on in production.** `src/server/auth/devSession.ts:25-28`, `src/server/config.ts:11-16`.
   - `cc_dev_session` is an unsigned email. Anyone can set `cc_dev_session=victim@x.com` and become that user.
   - With the default settings this is refused in production: `resolveBackend` throws and the proxy fails closed. So the "memory backend refuses production" criterion holds.
   - But `CAREER_CENTER_ALLOW_TEST_BACKENDS=1` re-enables it with no other guard, and it is listed in `.env.example:22`. If it is set by mistake on Vercel, a public deployment gets trivially forgeable accounts.
   - Fix: also refuse when `VERCEL`/`VERCEL_ENV` is set, or sign the cookie with an HMAC secret. Document the variable as local-only.

6. **Should-fix (missing tests): none of the Supabase code paths are tested.**
   - Untested: the `getClaims` branch of `getCurrentUser` (`src/server/auth/index.ts:24-29`), the Supabase branch of the proxy (`src/proxy.ts:34-56`), `SupabaseProfileRepository` (`src/server/db/supabase.ts`), and the Supabase login/sign-up branch (`login/route.ts:26-39`).
   - Every 401 and isolation test runs on the memory backend only. A forged or expired Supabase session returning 401 is never exercised. Real per-user isolation rests entirely on RLS, and the RLS script has not been run.
   - Fix: add unit tests with a mocked Supabase client: `getClaims` error, missing claims or no `sub` → null → 401. Also cover the proxy redirect when there are no claims, and that the repository calls the `replace_profile` RPC with no user id argument.

7. **Should-fix: `ProfileService.update()` saves domain output without validating it.** `src/server/services/profileService.ts:24-28`.
   - `update()` is the documented entry point for other features (api-contracts says Partner B uses `getProfileService(user)`), but it never runs `validateProfileInput`.
   - The existing test passes `"x"` as a skill id (`profileService.test.ts:357`). A non-UUID id like that would be stored as-is in memory and fail the `::uuid` cast in Postgres (a 500).
   - Fix: run `validateProfileInput(result.value)` before `repo.replace` in `update()`.

8. **Nit (test overclaims): the e2e isolation test claims something it never checks.** `e2e/auth.spec.ts:34`.
   - The comment says "Bob's empty profile did not overwrite it", but Bob never saves anything.
   - The route-level test (`route.test.ts:67-77`) does cover a write by Bob, so the criterion is still evidenced.
   - Fix: have Bob add a skill and confirm Alice's list is unchanged.

9. **Nit (log hygiene): user data reaches server logs.** `0001_profile.sql:128` puts the skill name in the exception text. `db/supabase.ts:35,51` wraps `error.message`, and `http.ts:51` logs it. Skill names are user career data, against A09's "no resume text in logs". Fix: drop the name from the raise, or log only the error code.

10. **Nit (cross-user existence check): skill and evidence ids are global primary keys chosen by the client.** `0001_profile.sql:10,27`.
    - If Bob submits a skill id that belongs to Alice, he gets a 500 instead of a 200. That tells him the id exists.
    - Ids are not shown to other users, so the risk is low.
    - Fix: map the primary-key violation to a 400/409, or use a composite primary key `(user_id, id)`.

11. **Nit: `readJson` reads the whole body into memory before checking its size** when `Content-Length` is absent (chunked upload). `http.ts:26-29`. Platform limits cap this. Fix: read the stream with a running byte count.

12. **Nit: a 401 during a save is treated like any other failure.** `useProfile.ts:66`. If the session has expired, the user sees a generic save error with no sign-in prompt or redirect.

13. **Nit (schema):** `updated_at` is never maintained (no trigger, and the RPC never sets it). The RPC does not enforce the 50-evidence-per-skill limit (the app does). `btrim` in SQL trims only spaces, while JS `trim` also trims tabs and non-breaking spaces; that is harmless because the app sends trimmed values.

**No problems found in these areas:**
- **User id from the client:** none. All handlers use `withUser` and `getCurrentUser`. `userId` in the body is dropped by the validator and by the route.
- **Open redirect:** none. `safeNextPath` is applied on the server, and the login form uses it.
- **Error messages:** generic. 500s give no internal detail to the client.
- **RLS policies, grants, invoker function:** sound in design. The composite foreign key correctly blocks attaching evidence to another user's skill, since referential checks bypass RLS and the `(skill_id, user_id)` pair cannot match.
- **RLS test script:** its logic is reasonable, but it is unverified. Bob's UPDATE/DELETE row counts are never asserted directly; only the later check that Alice's data is intact covers them.

### Acceptance criteria (#2)

| Criterion | Status | Notes |
|---|---|---|
| Signed-out `/api/profile` gets 401 JSON; signed-out `/profile` redirects to `/login` | Met (memory backend) | `route.test.ts:38`, `proxy.test.ts`, e2e. The Supabase 401 path is untested (finding 6). |
| User B never sees or changes A's skills (integration test) | Partially met | Route, service and e2e tests prove it for memory. On Supabase it rests on RLS, which has not been run. |
| `userId` in the body is ignored | Met | `route.test.ts:79`, `profileInput.test.ts:139`. |
| PUT rejects invalid input with 400 `validation_failed` and per-field messages | Mostly met | Every listed case is tested. Gap: non-`//` http URLs pass and become a 500 on Supabase (finding 2). |
| T1 page behaviour still works, persisted on the server; a failed save shows an error and keeps the edit visible | Not met | The error is shown, but the edit is reverted and the input cleared, and the test asserts that (finding 1). |
| Migration with RLS on every table; RLS test script provided | Met (unverified) | All 4 tables have RLS and 4 policies each. Script provided, not run. Concurrency race noted (finding 3). |
| Memory backend refuses production | Met, with a caveat | It throws when `NODE_ENV=production`. One env var overrides it, and with it on the forgeable cookie works in production (finding 5). |
| Shared header shows nav links, the user's email and Sign out | Met | `AppHeader.tsx`. Covered only by e2e (`auth.spec.ts:4-17, 40-46`); no unit test. |
| RED, GREEN, REFACTOR commits in order | Met | 69bb0ef, then 1b88bdb, then ce43ad7, with evidence files. |
| Security SA1 / SA2 / SA3 / SA6 / SA7 | SA1 met. SA2 partial (RLS unverified). SA3 met apart from the URL gap. SA6 met: no secrets found in the diff. SA7 met for client responses; logs contain user data (finding 9). | |

---

## Resolution (written by the writer session after the fixes)

Validation after the fixes: `evidence/p3/tdd/issue-2-auth-profile/04-after-review-fixes.txt`
(typecheck + lint clean, 167 tests, coverage 84.74 % lines, 8 E2E).

| # | Resolution |
| --- | --- |
| 1 | **Fixed.** A failed save no longer reverts: the edit stays on screen, the alert says it is not saved, and a "Retry saving" button resends the current profile; a later successful save also stores it. Tests replaced: "keeps the edit visible… saves it on Retry", "a later successful save also stores an earlier unsaved change". |
| 2 | **Fixed.** `isHttpUrl` now also requires `^https?://`; the three reported strings were added to the URL test cases. |
| 3 | **Fixed (unverified SQL).** `replace_profile` takes `pg_advisory_xact_lock(hashtextextended(v_user::text, 0))` first. Not run against Postgres yet. |
| 4 | **Fixed.** `readJson` (and logout, which has no body) require `Content-Type: application/json`, else 415. New tests send login/logout as a `text/plain` form and expect 415 and no cookie change. |
| 5 | **Fixed.** Test backends are refused whenever `VERCEL`/`VERCEL_ENV` is set, regardless of `CAREER_CENTER_ALLOW_TEST_BACKENDS`. Test added. The cookie is still unsigned (dev/test only), noted as accepted risk. |
| 6 | **Partly fixed.** `src/server/supabase-paths.test.ts` covers `getClaims` success/error/no-claims/no-sub, 401 from the API, the repository RPC call (no user id), session-user guard, row mapping, code-only errors, and the proxy redirect — all with a mocked client. The Supabase login branch and real RLS remain unverified until a Supabase project exists. |
| 7 | **Fixed.** `update()` re-validates with `validateProfileInput` before saving; test added. |
| 8 | **Fixed.** The E2E test now has Bob save a skill and checks Alice's list is unchanged. |
| 9 | **Fixed.** No skill name in the SQL exception; repository errors carry only the Postgres error code. |
| 10 | **Deferred** (low risk; ids are never shown to other users). Recorded in the handoff's known issues. |
| 11 | **Deferred** (platform request limits cap it). Recorded. |
| 12 | **Fixed.** A 401 during a save shows "Your session has expired…" instead of a generic error. |
| 13 | **Deferred.** `updated_at` trigger and DB-side evidence cap are recorded as schema follow-ups. |
