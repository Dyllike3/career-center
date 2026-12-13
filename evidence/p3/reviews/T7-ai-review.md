# T7 — Independent AI review (Experiences & Projects, local issue #6)

- **Reviewer:** a separate Claude Code sub-agent (fresh context, read-only), started by the writing session on 2026-12-13. It was given the T7 spec, the project rules, and the instruction to review `git diff p3/4-adaptive-interview...HEAD` in `E:\career-center-wt\experiences-projects` with the C.L.E.A.R. headings.
- **Commit reviewed:** `88e1998` (branch `p3/6-experiences-projects`).
- **The review is reproduced verbatim below.** Our resolution of each finding is in the table at the end. This is an AI review; it does not replace the other partner's human review.

---

One-line summary: T7 is well built. Every acceptance criterion and security criterion I checked holds. Isolation and validation are tested. `contracts.ts` is unchanged. The findings are Minor or Nit, and most are about stale project skill links and small test gaps.

Blockers: none.

I based this only on reading the code (`git diff p3/4-adaptive-interview...HEAD` in `E:\career-center-wt\experiences-projects`). I ran no tests, typecheck, lint or builds. The pass counts in `evidence/p3/tdd/T7/02-green.txt` and `03-refactor.txt` are the writer's claims, not something I checked. I did confirm with git that the RED test files did not change between the RED commit `30ee12d` and the GREEN commit `b9ce718`. The only test file that changed is `src/proxy.test.ts`, and the GREEN log says so.

## Acceptance criteria

| # | Criterion | Verdict |
|---|---|---|
| 1 | Nav link plus sign-in required | Met. `NAV_LINKS` and `PRIVATE_PREFIXES` both include `/experience`. `proxy.test.ts` covers the redirect. The route test covers 401 for all 8 handlers. |
| 2 | Experience add / edit / delete and validation | Met. `validateExperienceInput` covers required 1–200 chars, real ISO dates, end ≥ start, empty end = current, and description ≤ 4000. These limits match the `0001_profile` CHECK constraints. |
| 3 | Project add / edit / delete, http(s) URL ≤ 2000, ≤ 50 links that must exist in the profile | Met. `isHttpUrl` requires `//`, matching the DB regex. `resolveSkillLinks` checks links against the profile on the server. |
| 4 | Linking never changes a skill (with a test) | Met for create: the route test checks that the profile is deep-equal after POST, and the E2E checks the Profile page. Nothing in the code writes to the profile. The update path is not tested (see E3). |
| 5 | Stored on the server, survives a refresh | Met. Memory backend plus the Supabase repository (Supabase not run against a real project). The E2E reloads the page. |
| 6 | Isolation, 404 for another user's id | Met. The route test covers list, PUT and DELETE for both resources, then checks Alice's data is unchanged. Memory storage is keyed by user. Supabase filters on `user_id` and RLS exists (not run against a real project). |
| 7 | 400 `validation_failed` with field messages; max 100 per resource | Met for experiences. The project cap is implemented but not tested (E1). |
| 8 | Unit, integration, component and E2E tests | Met. |

Security criteria:
- **SA1 (identity from session):** holds. `withUser` supplies the user, unknown body fields are dropped, and a test sends `id`/`userId` in the body.
- **SA2 (isolation tested):** holds, as in criterion 6.
- **SA3 (input validated):** holds. There is also a 32 KB body limit and the JSON content-type check.
- **SA6 (no secrets):** nothing found.
- **SA7 (safe errors):** holds. Supabase errors expose only the Postgres code, and unexpected errors return a generic 500. The 400 message on a bad skill link repeats only the user's own skill names.
- **SA8 (dependencies):** no new dependencies.

## C — Context

No findings. Layers are respected:
- `src/lib/careerHistory.ts` is pure.
- The route files are 8-line wrappers around `recordRoutes`.
- They reuse `withUser`, `readJson` and `getProfileService`.
- `contracts.ts` has no diff, and `Experience`/`Project` are used as defined.

## L — Logic

**L1 — Minor — `src/server/services/careerHistoryService.ts:38-43`, `src/app/experience/page.tsx:276-277`: links go stale, and a stale link blocks editing.**
- **What happens:** project links are stored as skill names. Renaming or deleting a skill on the Profile page does not update or remove them.
- **Scenario:** a user links a project to "React", later deletes "React" from the profile, then edits only the project's description. The PUT re-checks every link and returns `400 skillNames: "Not in your profile: React…"`. The UI keeps the stale checkbox visible, so the user can untick it, but the 400 is unexpected for an unrelated edit.
- **Effect on Partner B:** `projectService.list()` can return `skillNames` that are no longer in the profile. Matching them against profile skills for F10 would silently miss.
- **Fix:** either (a) re-check only newly added links on PUT and keep existing ones, or (b) document in `api-contracts.md` and `partner-b-handoff.md` that `skillNames` may include names no longer in the profile, and that readers should match with `normalizeSkillName` and ignore misses. A note in the handoff is the minimum.

**L2 — Minor — `src/server/services/careerHistoryService.ts:20-25`: the 100-item cap has a race.**
- **Scenario:** `list()` then `insert()` is not atomic, so two parallel POSTs at 99 items both pass and the user ends up with 101. The database has no cap, so the limit is soft.
- **Risk:** low with one user's browser. It matters more if Partner B or automation ever calls the create path.
- **Fix:** accept and document it as a soft limit, or enforce the cap in the database (a trigger, or an RPC that counts and inserts in one transaction) when #5 lands.

**L3 — Minor — `src/app/experience/page.tsx:222`: a failed profile load is silently ignored.**
- **Scenario:** `/api/profile` returns 500 or 401 while `/api/projects` succeeds. `skills` stays `[]` and the page says "Add skills to your profile to link them here." That is wrong for a user who has skills.
- **Fix:** when `!profile.ok`, show a short alert or field note such as "Could not load your skills."

**L4 — Nit — `src/server/db/memory.ts:89,97` vs `src/server/db/supabaseHistory.ts:961,976`: id matching differs by backend.**
- **Scenario:** a PUT with an upper-cased UUID returns 404 on the memory backend but matches in Postgres, where uuid comparison ignores case.
- **Fix:** none needed, since the UI always sends ids back as received. Optionally lower-case ids in the service.

**L5 — Nit — `src/server/historyRoutes.ts:45-48,49-52`: `await ctx.params` runs outside `withUser`/`withErrors`.**
- **Scenario:** a rejected `params` promise would skip the JSON error envelope. In practice Next always resolves it.
- **Fix:** optionally move the await inside the wrapped handler.

## E — Evidence

**E1 — Minor — `src/app/api/experiences/careerHistory.test.ts:217-224`: only the experience cap is tested.**
- **Scenario:** a regression that dropped the `"projects"` limit would not be caught.
- **Fix:** add the same loop test for `/api/projects`.

**E2 — Minor — `src/app/experience/page.test.tsx`: some UI paths have no component test.**
- Project edit has no component test.
- Neither does experience delete.
- The stale-link checkbox path is untested.
- The non-field error banner is untested; the limit message has no `fields`, so it takes this path.
- **Fix:** add one test each for project edit and the limit or error banner.

**E3 — Nit — the "skill unchanged" check covers create only.**
- **Fix:** also check the profile after a project PUT that changes links (AC4).

**E4 — Nit — process: the third TDD commit is not a `refactor(...)` commit.**
- `a18a259` is titled `test(experience): …` and its log is `03-refactor.txt`. The log honestly says no production code changed.
- `conventions.md`/`testing.md` expect a `refactor(x):` commit.
- **Fix:** say this explicitly in the PR's RED/GREEN/REFACTOR section instead of listing `a18a259` as the refactor commit. Do not rewrite history.

## A — Architecture

**A1 — Nit — `src/server/db/supabaseHistory.ts:74` (`(data ?? []) as Row[]`): rows read back from the database are cast, not validated.**
- `conventions.md` says stored data should also be validated.
- This matches the existing `supabase.ts` and `supabaseInterview.ts`, and the DB CHECK constraints match the validators, so the risk is low.
- **Fix:** none required for consistency. Optionally run `fromRow` output through the validators.

No new dependencies. The generic `RecordRepository<T>` / `recordRoutes` pair is a reasonable shared abstraction for two identical resources.

## R — Risk

No findings beyond L1 and L2:
- **Links:** the URL is http(s)-only in the validator and the DB, and rendered with `rel="noopener noreferrer"`.
- **Text:** React escapes all text.
- **Writes:** the user's id is never written. `user_id` defaults to `auth.uid()`, and the RLS `with check` covers inserts.
- **Repository safeguards:** malformed ids short-circuit to 404 before any query. A repository used for a different user throws.
- **Logs:** error messages strip Postgres detail.

The Supabase path is tested only with a mocked client. RLS has not been run against a real project; that is #5, and the spec says so.

---

## Resolution (writer)

Fix commit `bdce511`. Before/after test runs: `evidence/p3/tdd/T7/04-after-review-fixes.txt` (3 new tests failing before the fix for the intended reason, 338 passing after). Full validation after the fixes: `evidence/p3/tdd/T7/05-validation.txt`.

| # | Severity | Resolution |
| --- | --- | --- |
| L1 | Minor | **Fixed** with option (a) plus the documentation in (b). On `PUT`, links the project already has are kept with their stored spelling even if the skill left the profile; only new links are checked (`resolveSkillLinks(names, profile, alreadyLinked)`). `api-contracts.md` and `partner-b-handoff.md` now say that `Project.skillNames` may contain names no longer in the profile. Unit and route tests added; also checked in the browser (`browser-check.md`). |
| L2 | Minor | **Accepted** and documented as a soft limit in `api-contracts.md`. One user's browser is the only caller. Enforce it in the database if that changes. |
| L3 | Minor | **Fixed.** The project form shows "Could not load your skills. Reload the page to link skills." instead of the misleading "add skills" hint. Component test added. |
| L4 | Nit | **Accepted.** The UI always sends ids back as received. |
| L5 | Nit | **Fixed.** `ctx.params` is awaited inside the `withUser` wrapper. |
| E1 | Minor | **Fixed.** Test for the 100-project cap. |
| E2 | Minor | **Fixed** (tests for project edit, experience delete, and the non-field error alert). The stale-link checkbox is covered indirectly: the route test covers the server side, and the browser check covers the UI. |
| E3 | Nit | **Fixed.** Route test: the profile is unchanged after a `PUT` that changes links. |
| E4 | Nit | **Accepted.** The PR draft says plainly that the third commit `a18a259` added tests and did not refactor production code. History is not rewritten. |
| A1 | Nit | **Accepted** for consistency with the existing Supabase repositories. The DB CHECK constraints match the validators. |

