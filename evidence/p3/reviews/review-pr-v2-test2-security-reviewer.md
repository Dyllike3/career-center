<!-- /review-pr V2 test run (agent definitions + V2 rules), security-reviewer output. Target: local issue #10 at bfa93b7
(range p3/7-partner-b-handoff...bfa93b7, pre-fix). Blind run: told not to read later commits or #10 reviews.
Saved verbatim (harness indentation removed). AI review, not a human review. -->

AI security review (not a human review) of local issue #10 Job Center, range `p3/7-partner-b-handoff...bfa93b7`, by security-reviewer

Scope: 27 files, +2367 lines, read from a `git archive bfa93b7` extract in the scratch directory `/private/tmp/claude-501/-Users-fiona-Desktop-career-center/65e22311-cf7f-4685-8593-0b198a6a1ffb/scratchpad/v2-sec/src`. I did not look at later commits or at the #10 reviews. The spec is the #10 section of `docs/issue-plan.md` at bfa93b7.

**What I ran** (read-only, in the scratch directory, with `node_modules` symlinked):
`npx vitest run src/lib/jobs.test.ts src/app/api/jobs src/server/services/jobService.test.ts src/server/db/jobs src/app/jobs`
Real output: `Test Files 5 passed (5)`, `Tests 50 passed (50)`. I did not run the full suite, E2E, coverage, lint or typecheck.

The repository secret scanner (`.githooks/pre-commit`) does not exist at this commit, so I could not run it. Instead I ran a keyword grep (`sk-|secret|apikey|api_key`) over the new job code and the migration. The only hit is the fixture string "secret row detail" in `src/server/db/jobs/supabase.test.ts:135`, which is deliberate test data used to check that the message is not leaked.

## SA1 Identity from session only: PASS
- Every handler goes through `withUser`, which gets the user from `getCurrentUser()` and returns 401 otherwise (`src/server/http.ts` `withUser`).
- `POST` passes only `body.value` to `service.create`. `validateJobInput` (`src/lib/jobs.ts`) copies only `title`, `company`, `url` and `description`. `id` and `createdAt` come from `deps.newId` and `deps.now` (`jobService.ts` create), and `requirements` is hard-coded to `[]` in `buildJob`.
- The test at `src/app/api/jobs/jobs.test.ts:66` sends `userId` in the body and checks it is ignored. The 401 test at line 46 covers every route.
- In `[id]/route.ts` the dynamic segment is read from `params`. That is only the resource id and is always combined with `user.id`.

## SA2 Isolation: PASS in memory and mocked tests. UNVERIFIED against a real Supabase project.
- The service always passes `user.id` to the repository. The Supabase repository filters every query with `.eq("user_id", userId)` and `assertSessionUser` throws on a mismatch (`src/server/db/jobs/supabase.ts`: list, get, update and delete use `.eq("user_id")`).
- `not_found` is returned for a missing id, another user's id and a non-UUID id (`jobService.ts` get/update/remove, `isUuid`). The route maps it to 404 "Job not found." with no distinction between the cases (`respond.ts`). The test at `jobs.test.ts:167` covers get, patch and delete.
- `supabase/migrations/0010_jobs.sql`:
  - RLS is enabled.
  - `revoke all ... from anon, authenticated`, then a grant to `authenticated` only.
  - Four policies, all `to authenticated` with `(select auth.uid()) = user_id`. Update has both `using` and `with check`.
  - `user_id` is `not null` with a cascade to `auth.users`, and there is `unique (id, user_id)`.
- `supabase/tests/rls_jobs.sql` is written but has never been run. Per the file's own header it was never run against a project. It covers cross-user read, update and delete, insert as another user, and anon access. It does not cover moving a row to another owner with an `UPDATE ... SET user_id` (see finding 4).
- The mocked Supabase test file proves only that the right filters are called, not that the database enforces anything.

## SA3 Input validated: PASS, with two low notes
- `validateJobInput` and `validateJobPatch` (`src/lib/jobs.ts`) enforce:
  - title 1–150 after trimming;
  - company at most 150;
  - url at most 2000 and `isHttpUrl`;
  - description at most 20 000;
  - non-strings rejected;
  - blank optional strings treated as absent or cleared;
  - a patch with no known field rejected.
- `isHttpUrl` (`src/lib/profileInput.ts:32`) requires `^https?://` and a parseable URL. This matches the DB check `url ~* '^https?://'`, so `javascript:` and `data:` URLs are rejected. The rendered `<a href>` (`page.tsx:152`) therefore only ever receives http(s) URLs, and it uses `rel="noopener noreferrer"`.
- Body limits: `readJson(request, 64 KiB)` returns 415 for a non-JSON content type, 413 over the limit, and 400 for invalid JSON. Note: a stored title-only difference exists. Limits are JS UTF-16 lengths in the app and code-point counts in Postgres, so the app is equal or stricter, which is safe.
- Low: `readJson` buffers the whole body with `request.text()` before measuring it when there is no `content-length` (chunked). This is existing shared code, not introduced by #10.
- Low: `DELETE` has no body, so the JSON content-type check is not applied. A cross-site DELETE still needs a CORS preflight, which the app does not grant. I did not test this at runtime.

## SA4 AI output validated and confirmed: NOT APPLICABLE
No AI is involved in #10 (matches the spec).

## SA5 Untrusted documents: NOT APPLICABLE for #10, with a forward note
- The description is stored verbatim and rendered as React text inside `<pre>` (`page.tsx` around line 160). There is no `dangerouslySetInnerHTML` and no `innerHTML` in the new files.
- When #11 sends this text to a model it must be delimited as data, with a prompt-injection fixture test.

## SA6 No secrets: PASS
No keys or tokens in the new code, migration, tests or fixtures (grep result above). No `NEXT_PUBLIC_` additions. The scanner could not be run (see above).

## SA7 Safe errors: PASS
- The Supabase repository throws `Could not <action> jobs (code <pg code>)` only, and drops the database message, which can contain row data (`supabase.ts` `fail`). `supabase.test.ts:135-142` checks that the message is not leaked.
- `withErrors` returns a generic 500 "Something went wrong" and logs only `error.message` (the code-only message above).
- The 404 message is generic. Validation messages are static text and do not echo input.
- Not verified at runtime: the exact Postgres error codes seen in a real project.

## SA8 Dependencies: PASS
`package.json` and `package-lock.json` are not in the diff. `npm audit` was not run (no network).

## Other findings

| # | SA or topic | file:line | Severity | Finding | Suggested fix |
| --- | --- | --- | --- | --- | --- |
| 1 | SA3 / AC7 limit | `src/server/services/jobService.ts` (create: `repo.list(...).length >= max` then `repo.create`) and `supabase/migrations/0010_jobs.sql` | Low to medium | The 100-job cap is a read-then-insert check. Concurrent POSTs from the same user can pass together and exceed 100. The database has no enforcement. The impact is bounded storage abuse by an authenticated user, up to 20 KB per row, and there is no rate limit. | Enforce the cap in the database (a `before insert` trigger counting the user's rows, or an RPC). Note the limitation in the PR until then. |
| 2 | Data integrity | `src/server/db/jobs/supabase.ts` update and `jobService.ts` update | Low | Update is read-modify-write and writes all columns, so concurrent PATCHes lose updates (last write wins). `updated_at` is set from the app clock, not the database. | Accept and document, or update only the changed columns. Add a `moddatetime` trigger if wanted. |
| 3 | SA2 / A04 | `src/server/db/jobs/supabase.ts` create | Low | `created_at` is written from the client-built job (the server's `now()`). It is not user controlled, so this is fine, but it bypasses the column default. | Informational. |
| 4 | SA2 test gap | `supabase/tests/rls_jobs.sql` | Low | The RLS script has no check that an owner cannot change `user_id` through `UPDATE` (the `with check` clause). It also has no check that an `update` or `delete` by `anon` fails. It has never been run. | Add the `SET user_id` case and run the script on a test project before release. |
| 5 | A04 / A09 | `src/app/api/jobs/route.ts` | Low | No rate limit on job writes. `security.md` lists a rate limit as open for AI routes only. | Revisit when #11 adds AI use of the stored text. |
| 6 | Cost | `src/server/services/jobService.ts` list | Low | The list returns up to 100 jobs with up to 20 000 characters each (about 2 MB) on every page load. This is not a security risk, only a performance and cost point. | Return a summary in the list response if it becomes slow. |
| 7 | Routing | `src/proxy.ts` | Info | `/jobs` was added to the private prefixes and matches `/jobs` and `/jobs/…`. API routes return 401 by design. The AC1 redirect for the page is covered by the E2E spec, which I did not run. | None. |

## Verdict: approve with changes

No high-severity findings. The identity, validation, error-handling and XSS controls are present and covered by tests that I ran and that passed. The changes I would ask for before merge are:
- Recording finding 1 (the non-atomic job cap) as an accepted risk, or enforcing the cap in the database.
- Adding the finding 4 case to the RLS script.

The Supabase repository and the RLS policies cannot be called secure until they have run against a real project.

## Not verified
- The Supabase repository and RLS against a real project. `rls_jobs.sql` has never been run, and the repository was tested only with a mocked client.
- GitHub Actions, CodeQL, gitleaks and `npm audit`, because there was no network.
- The secret scanner, because `.githooks/pre-commit` does not exist in this extract.
- The Playwright E2E tests, the full test suite, coverage and the lint and typecheck gates. I ran only the five targeted test files.
- Runtime browser behaviour of the `/jobs` redirect and the XSS rendering. I checked these by reading the code and the tests only.
- Cross-origin and CORS behaviour of the DELETE route, by reasoning only.
