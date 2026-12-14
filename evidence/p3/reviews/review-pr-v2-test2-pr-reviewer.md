<!-- /review-pr V2 test run (agent definitions + V2 rules), pr-reviewer output. Target: local issue #10 at bfa93b7
(range p3/7-partner-b-handoff...bfa93b7, pre-fix). Blind run: told not to read later commits or #10 reviews.
Saved verbatim (harness indentation removed). AI review, not a human review.
Consolidator note (added by the writer, not part of the review): finding 11 was NOT reproduced; the header comment of
src/server/db/jobs/supabase.ts at bfa93b7 is complete. See docs/review-pr-iteration.md. -->

AI review (not a human review) of local issue #10 Job Center, range p3/7-partner-b-handoff...bfa93b7, by pr-reviewer

Scope: 27 files, 4 commits (docs, RED, GREEN, refactor). I extracted bfa93b7 into the scratch directory `/private/tmp/claude-501/-Users-fiona-Desktop-career-center/65e22311-cf7f-4685-8593-0b198a6a1ffb/scratchpad/v2-pr` and ran checks there. node_modules was symlinked, with no installs and no network. The spec is the #10 section of docs/issue-plan.md at bfa93b7. I did not look at later commits or at any #10 review files.

**Ran (real output):**
- `npm run typecheck` passed.
- `npm run lint` printed no errors.
- `npx vitest run`: 23 files and 272 tests passed.
- Coverage on the new code: all new files combined 93.41 % statements and 84.28 % branches. `jobs.ts` is 98.7 %, `app/jobs` 91.7 %, `server/db/jobs` 88.7 %. AC15 is met for new code (the author's evidence reports 89.74 % lines overall).
- `prettier --check src e2e supabase` reported 56 files. These are mostly Partner A files this branch did not touch, and this base has no format baseline. I did not attribute them to #10.
- E2E, build and the secret scanner were not run. The scanner (`.githooks`) is absent from this base.

## C - Context
- The layering is correct. `src/lib/jobs.ts` is pure. The repository and service live under `src/server`. Routes are thin and reuse `withUser`, `readJson`, `ok` and `fail`.
- `TargetJob` in the shared contract is unchanged, as the spec requires. Changes outside #10 are limited to one nav entry (`AppHeader.tsx`) and one `/jobs` entry in the `proxy.ts` private prefixes. Both are necessary and minimal.
- No Partner A or Partner B reserved features were implemented. Requirements stay `[]`.
- **Finding 1 (low):** docs were not updated. `docs/architecture.md:115` still lists Job Center as "planned". `docs/database-schema.md:120` and `docs/api-contracts.md:132-133` do not describe the actual envelope. They do not mention the `409 conflict` limit, the `DELETE` response of `{ id }`, or `updated_at`. The Definition of Done requires "Docs/contracts updated when behavior or interfaces changed".
- **Finding 2 (low):** `src/app/api/jobs/[id]/route.ts` hand-wraps `withUser(...)(request)` inside each exported handler because `withUser` does not forward route params. This works and is commented. A small `withUser` params overload would be cleaner, but it is shared code, so it is out of scope here.

## L - Logic
I checked each acceptance criterion against the code.
- **AC1:** `withUser` returns 401. The 401 test covers every route. `/jobs` is added to `PRIVATE_PREFIXES`, and E2E asserts the redirect to `/login?next=%2Fjobs`. I did not run E2E.
- **AC2:** the server builds the id with `crypto.randomUUID`, the timestamp, and `requirements: []`. `validateJobInput` copies only the four known keys, so `userId`, `id`, `requirements` and `createdAt` in the body are ignored. This is tested.
- **AC3:** the title is trimmed and must be 1–150 characters. The limits are company 150, url 2000 and description 20,000. `isHttpUrl` requires `^https?://`, so `javascript:` is rejected and a `http:evil` form is rejected. Blank optional fields are treated as absent. A non-string value gives "must be text". `null` and `undefined` are treated as absent on create. That is acceptable for `null`.
- **AC4/AC5:** every repository call is scoped by `userId`. A non-UUID id returns `not_found` before any storage call. A job owned by another user returns 404, never 403. This is tested at the service and route level.
- **AC6:** the patch applies only the supplied fields. `null` or `""` removes company, url or description. A blank title is rejected. A body with no known field returns `body: Provide at least one field`. Ordering is get (404) and then validate (400), so an unknown id gets 404 even when the body is invalid. That is reasonable.
- **AC7:** the limit check runs before the insert, and the 101st `POST` returns 409. **Finding 3 (medium):** the check is `list().length >= 100` and then `create`. It is not atomic, so two concurrent POSTs at 99 jobs can both pass and give a user 101. There is no DB-level enforcement. It also loads every row, including 20 KB descriptions, only to count them. Suggested fix: a `count` method (`select count head`), and a trigger or a count-guarded insert in the migration. If the check stays best-effort, document that.
- **AC8/AC9:** 400, 415 and 413 are tested, and the 500 test asserts that no internals leak. The 500 is produced by the shared `withErrors`.
- **AC13 (UI):**
  - **Finding 4 (low):** `maxLength` on the title and company inputs silently truncates pasted text instead of surfacing the server error. The URL and description have no client limit, so the server error shows instead. This is inconsistent and minor.
  - **Finding 5 (low):** `useJobs.update` always PATCHes all four fields. This is correct because `""` clears, but it means "edit title only" overwrites a description that changed in another tab. This is last-write-wins and is accepted per D4.
  - **Finding 6 (low):** after a failed delete, the confirm panel closes and the error appears in a separate region above the list, not next to the item.
- **Finding 7 (low):** `SupabaseJobRepository.list` orders only by `created_at`. Jobs created in the same millisecond have an unstable order. The memory repository documents "later insert first". Add `id` as a secondary order for determinism.

The domain rules (`confirmed-gap`, AI proposals) do not apply, because #10 has no AI.

## E - Evidence
- The commit order is correct: docs (35aa1e2), then RED (c1ea09d), then GREEN (b9e9764), then REFACTOR (bfa93b7). RED, GREEN and REFACTOR evidence files exist under `evidence/p3/tdd/issue-10-job-center/`.
- **Finding 8 (low):** the GREEN file says the "implementation is uncommitted" at the time of the run, and it records a lint `exit=1` that is corrected in the same file. The correction is honest. The GREEN log also records a first E2E run with 6 failures before the later pass. I cannot verify any E2E claim without running it; the "14 passed" figure is self-reported.
- The tests are meaningful:
  - **Isolation:** the service test and the route test cover user B's list, get, patch and delete.
  - **Storage failure:** the 500 test injects an error containing "hunter2" and asserts it is absent from the response.
  - **Supabase repository:** it asserts the `eq("user_id")` and `eq("id")` calls for update and delete. The assertion is `toHaveLength(2)`, so it would fail if either scope were dropped. It also asserts that only the Postgres code is surfaced in errors.
  - **XSS:** the page test checks that `<script>` is shown as text and that `querySelector("script")` is null.
  - **Input validation:** the `javascript:` URL test keeps the user's input on screen.
- **Finding 9 (medium):** the Supabase repository tests use a Proxy mock that records calls but never verifies SQL semantics. `supabase/tests/rls_jobs.sql` and the migration are written but were never run, which the author discloses (AC11 and AC12 say so). The limit race (Finding 3) is also untested. I read the rls file's purpose from the diff stat but did not execute it. It needs a real Postgres.
- **Finding 10 (low):** there is no test for a patch with a non-string value, for exactly 150, 151 or 2000 characters at the boundary, or for a URL whose scheme is mixed case. `jobs.ts` line 157 is uncovered. The branch coverage is 84 %, which is fine.

## A - Architecture
- No dependencies were added (`package.json` is not in the diff). The `JobRepository` has memory and Supabase implementations behind `getJobRepository`, following the existing pattern.
- The memory store is process-global, as with the profile repository, and has `resetMemoryJobs`.
- **Finding 11 (low):** the comment header in `src/server/db/jobs/supabase.ts` ends mid-sentence ("covered by"). Its continuation line "// against a real Supabase project..." sits at the top of `supabase.test.ts`, so the comment was split when the file was formatted. Cosmetic.
- The migration has `unique (id, user_id)` for later composite foreign keys, `revoke all` from anon and authenticated followed by an explicit grant to `authenticated`, RLS enabled, and four `to authenticated` policies with `(select auth.uid()) = user_id`. This matches the spec. The index is `(user_id, created_at desc)`, which covers "an index on user_id".
- **Finding 12 (low):** the migration's check `char_length(btrim(title)) between 1 and 150` uses `btrim`, which trims only spaces, while the app trims all Unicode whitespace. The app rule is stricter, so there is no gap. The `company` and `description` limits count untrimmed text, while the app counts trimmed text, so the app also accepts less. Fine.
- `updated_at` has no trigger. The repository sets it on update, and a direct SQL update would not. This is acceptable for now.

## R - Risk
- **SA1:** the user id comes only from `getCurrentUser`. The body's `userId` is ignored and tested.
- **SA2:** isolation is tested at the service and route level. RLS policies are written but unverified.
- **SA3:** validation has length limits and the 64 KiB body cap.
- **SA6/SA7:** no secrets found. The 500 envelope is generic. The Supabase repository error carries only the Postgres code.
- **SA4/SA5:** not applicable. However, the description is the future AI input for #11. It is stored verbatim and rendered inside `<pre>` as React text (no `dangerouslySetInnerHTML`), so XSS is mitigated.
- **URL rendering:** the stored URL is validated to `http(s)://` on the server. The page renders it as an `<a>` with `rel="noopener noreferrer"`. The only path to an unvalidated URL is a row written directly to the DB, and the migration check constraint blocks `javascript:` there too. The URL is never fetched server-side.
- **Finding 3 (above)** is the main risk: the per-user cap can be exceeded under concurrency, and each `POST` loads up to 100 full rows.
- There is no rate limit on writes. This is pre-existing and listed in the open security items.
- The 413 check reads the whole body (`request.text()`) before the byte check when no Content-Length is declared. This is shared `readJson` code and is not changed here.

## Verdict: approve with changes
The implementation meets the acceptance criteria I could check statically and by running unit tests. The required changes are small: the non-atomic and heavy limit check (Finding 3), the missing doc updates (Finding 1), and the unverified claims (Findings 8, 9), which the PR should state plainly.

| # | Heading | file:line | Severity | Finding | Suggested fix |
|---|---|---|---|---|---|
| 1 | C | docs/architecture.md:115, docs/database-schema.md:120, docs/api-contracts.md:132 | low | Docs still say "planned" and lack 409, the DELETE `{id}` body, and `updated_at` | Update the three docs in this PR |
| 2 | C | src/app/api/jobs/[id]/route.ts | low | Each handler re-wraps `withUser` because params are not forwarded | Optional `withUser` params support later, as a separate change |
| 3 | L/R | src/server/services/jobService.ts (`create`) | medium | Limit check is `list().length` then insert: racy, loads all rows, no DB enforcement | Add a count method and a DB trigger or guarded insert, or document it as best-effort |
| 4 | L | src/app/jobs/page.tsx (title/company inputs) | low | `maxLength` truncates silently, inconsistent with URL and description | Drop `maxLength` and rely on server messages, or add counters |
| 5 | L | src/app/jobs/useJobs.ts (`update`) | low | PATCH always sends all four fields | Send only changed fields |
| 6 | L | src/app/jobs/page.tsx (`confirmDelete`) | low | Failed delete error is shown away from the item | Show it inside the item |
| 7 | L | src/server/db/jobs/supabase.ts (`list`) | low | Order has no tie-break | `.order("id")` as a secondary order |
| 8 | E | evidence/p3/tdd/issue-10-job-center/02-green.txt | low | Self-reported E2E and build results; I could not confirm them | Reviewer or CI should re-run |
| 9 | E | src/server/db/jobs/supabase.test.ts, supabase/tests/rls_jobs.sql | medium | Mocked client only; the RLS script and migration were never run | State plainly in the PR; run before release |
| 10 | E | src/lib/jobs.test.ts | low | No boundary tests (150/151, 2000) or patch non-string case | Add them |
| 11 | A | src/server/db/jobs/supabase.ts (header comment) | low | Comment split mid-sentence | Rejoin the comment |
| 12 | A | supabase/migrations/0010_jobs.sql | low | No `updated_at` trigger; `btrim` vs JS trim differ slightly | Optional trigger |

## Not verified
- I did not run `npm run test:e2e`, `npm run build` or the secret scanner, so the 14-passed E2E claim and the build output are the author's.
- No real Supabase project: the RLS policies, the migration, `supabase/tests/rls_jobs.sql` and the repository against real PostgREST.
- Nothing on GitHub: CI, branch protection, PR text, issue links.
- The other partner's human review.
- Behaviour under concurrent requests (Finding 3 is reasoned from the code, not reproduced).
