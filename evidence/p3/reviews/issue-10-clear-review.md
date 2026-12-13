<!-- Independent AI review of branch p3/10-job-center (commit bfa93b7), run by a general-purpose
sub-agent in a separate context that received the diff location and the spec sources only.
Saved verbatim (harness indentation removed). This is NOT a human review; Partner A's human
review is still required. Resolutions: issue-10-resolutions.md. -->

# Independent C.L.E.A.R. review: #10 Job Center (`p3/10-job-center`)

I read the full diff against `p3/7-partner-b-handoff`. In the worktree, `npx vitest run` passed (23 files, 272 tests), and `tsc --noEmit` and `eslint src e2e` were clean. I did not run E2E, and I did not run `npx vitest run --coverage`. The RLS script and the Supabase path cannot be run.

## C - Context

- **C1 (low) `src/proxy.ts` and `src/app/AppHeader.tsx`.** The edits are one array entry each: `/jobs` added to `PRIVATE_PREFIXES` and "Job Center" added to `NAV_LINKS`. This is the minimum needed for AC1 and AC13. It is appropriate. The PR should say the files belong to Partner A and that A reviewed them. The proxy line is now over 100 characters. If the repo uses Prettier, check formatting (the diff shows no Prettier config issue). Not blocking.
- **C2 (low) `docs/database-schema.md:120`.** `target_jobs` is still listed as "Partner B, proposed" with no `updated_at`. The migration adds `updated_at`, `unique (id, user_id)` and the btrim title check. The conventions say `mutable tables also have updated_at`, so the migration is right and the doc is stale. Fix: update the table to match 0010 and mark it "written, unapplied", as for 0001.
- **C3 (low) `docs/api-contracts.md:132-133`.** It does not list the new status codes (409 `conflict` on the 101st job, 413, 415) or the DELETE response `{ id }`. Fix: add them.
- **C4 (low) layering.** The layers are respected. `src/lib/jobs.ts` is pure, the routes are thin, and `src/server` is not imported from client code. Pure helpers reuse `isHttpUrl` and `isUuid` from `profileInput`. Good.
- **C5 (low) `src/app/api/jobs/[id]/route.ts:8-31`.** The routes wrap `withUser(...)(request)` inside the handler after awaiting `params`. This works, and the comment explains why. It is unusual: the `await params` runs before authentication, which is harmless but not the documented `withUser` pattern. Fix (optional): extend `withUser` to forward the context. That is Partner A's shared file, so only note it.

## L - Logic

- **L1 (medium) `src/server/services/jobService.ts:72-80`, no storage-level cap (AC7).** The 100-job limit is a read-then-insert (`list().length >= 100`). Two concurrent POSTs at 99 jobs both pass, so the limit is soft. No SQL constraint or trigger backs it. Fix: either document the limit as best-effort, or add a Postgres check (a trigger counting rows). Also `list()` loads every row, including 20 KB descriptions, only to count. Fix: add `repo.count(userId)` using `select count`.
- **L2 (medium) `src/app/jobs/page.tsx:46-51` and `useJobs.ts` `remove`, double-click on "Confirm delete".** `confirmDelete` is not guarded and the button is not disabled while the request runs. A second click sends another DELETE and gets 404. The page then shows "The job was not deleted. Job not found." even though the first delete succeeded. Fix: add a `deleting` state and disable the buttons. Treat a 404 on DELETE as success on the client, since the goal is "gone".
- **L3 (medium) editing a job deleted in another tab.** `update` returns 404 and the page shows "Your changes were not saved. Job not found.". The form stays in edit mode for a job that no longer exists. The stale row stays in the list, and every retry fails. Fix: on a 404 from PATCH or DELETE, remove the job from local state and call `reset()`, or reload the list. Add a test; none exists.
- **L4 (low) `src/lib/jobs.ts:55-62` with `jobService.ts:96-98`.** On PATCH, a 404 for an unknown id is returned before validation (the service gets the job first). A bad body for an unknown id therefore gives 404, which is fine for non-disclosure. A body that is invalid JSON gives 400 before ownership is checked (the route reads the body first). This gives no cross-user leak.
- **L5 (low) `src/lib/jobs.ts` trim and AC10.** AC10 says the description is "stored verbatim", but `checkOptional` trims it. Leading and trailing whitespace is lost, and a description of only whitespace becomes absent. This is acceptable, but the test name "keeps job description text verbatim" (`jobs.test.ts:115`) overstates it. Fix: say "internal content is verbatim; the ends are trimmed". Also check that the test would fail if inner whitespace were collapsed.
- **L6 (low) UTF-16 versus code points.**
  - JS `string.length` counts UTF-16 units, while Postgres `char_length` counts characters. An emoji counts as 2 in TS and 1 in SQL, so TS is equal to or stricter than SQL.
  - TS-accepted values therefore always satisfy the SQL checks. This is the safe direction, but users get a lower limit than the SQL implies. Fix: document it, and optionally add a unit test with a 150-emoji title (rejected by the app).
  - Whitespace differs the other way. JS `trim()` removes tabs, newlines, NBSP and other Unicode spaces, while SQL `btrim` removes only spaces. The SQL title check is looser (a title of only tabs passes SQL), but the app rejects it first. Direct inserts are RLS-limited to the user's own row, so there is no escalation.
- **L7 (low) `memory.ts:25-30` and `isUuid`.** `isUuid` accepts uppercase UUIDs. Postgres `uuid` comparison is case-insensitive, but the memory repo does `j.id === id`. Requesting `/api/jobs/<UPPERCASE>` gives 200 on Supabase and 404 on memory. Fix: lowercase the id in the service (`id.toLowerCase()`), and add a test.
- **L8 (low) body-size edge, `respond.ts:18`.** The 64 KiB cap is byte-based. A valid 20 000-character description made of control characters or JSON escapes can exceed 64 KiB and return 413. For example, 20 000 `\u0001` characters are 6 bytes each, about 120 KB. Newlines are 2 bytes each, which is fine. Realistic input is unaffected. Fix: raise the cap to 128 KiB, or note the edge.
- **L9 (low) `__proto__` and arrays.** I traced the code. `JSON.parse('{"__proto__":{}}')` creates an own property, and the validators read only fixed keys. The value object is assembled with fixed keys, so there is no prototype pollution. Arrays and `null` are rejected by `isRecord`. This is correct, but there is no test for `__proto__`, whitespace-only values, or an astral-character boundary. Fix: add these three cases to `jobs.test.ts`.

## E - Evidence

Acceptance criteria and their proof:

| AC | Proven by | Verdict |
| --- | --- | --- |
| AC1 | `jobs.test.ts` (all 5 routes 401), E2E redirect | Proven |
| AC2 | `jobs.test.ts` create test (id regex, ignores `userId`) | Proven. It does not assert `createdAt` is server-made (only that it parses), and `userId`/`id` ignored is checked only indirectly (id regex and `requirements: []`). |
| AC3 | `jobs.test.ts` (limits, exact-limit, non-string), API 400 | Proven for the limits tested. Whitespace-only, unicode and `__proto__` are untested (L9). |
| AC4 | API test (alice and bob, newest first) | Proven in memory only. "Newest first" depends on insert order, not on `createdAt`. Under Supabase it relies on `order created_at` (the mock asserts that call). Within the same millisecond, ordering is not deterministic in SQL. |
| AC5 | API test: 404 for B on get/patch/delete, unknown id, malformed id | Proven. It covers `"1' or '1'='1"`. |
| AC6 | Service and validator tests | Proven. The "no known field rejected" case is covered at the validator level. |
| AC7 | API test 101st returns 409, service test | Proven sequentially. Not proven under concurrency (L1). |
| AC8 | API test (400, 415, 413 on POST) | Partly proven. 415 and 413 are not tested on PATCH, and not through the `content-length` header fast path. |
| AC9 | API test (500 leak) | Proven for GET list. The test mocks the memory repo, so it does not test the Supabase error path (which only carries the Postgres code). |
| AC10 | Page test, E2E markup test | Proven for rendering. The server-side "verbatim" is partly overstated (L5). |
| AC11 | `supabase.test.ts` (mock) | Described honestly. See E3 for weak spots. |
| AC12 | Not tested (SQL only) | Unproven; see R-items. The script was read, not run. |
| AC13 | Page tests plus E2E | Proven for the main paths. No test for a failed delete, edit-then-404, double submit, or focus. |
| AC14 | E2E | All four flows covered. "Two users" also checks the 404. |
| AC15 | evidence green file | I did not check the coverage numbers here, so treat as not independently verified. |

- **E1 (medium) `supabase.test.ts:100-118` filter check is weak.** The proxy-based fake records calls but not order or which query they belong to. `toContainEqual(["eq","user_id",ALICE])` in `list`, and the count-equals-2 check for update/delete, would still pass if an `eq` were attached to the wrong query in a chain. Also, `get` has no test that asserts its `eq("user_id")` and `eq("id")` at all (`get` test only asserts null on not-found). Removing `.eq("user_id", userId)` from `get` would still pass. Fix: add a `get` test asserting both filters, and record calls per query.
- **E2 (low) `supabase.test.ts` update test.** It does not assert that the payload excludes `user_id` or `id`, nor that `updated_at` is set. A regression that put `user_id` into the update payload would pass. Fix: assert the exact `update` argument shape.
- **E3 (low) mocked-only status.** The test file header correctly says "NOT behavior against a real Supabase project". The reference in the comment (`docs/ci-cd.md`) was not checked in this diff (it exists in the base branch of #16, not in this base). Verify the path exists.
- **E4 (low) `jobs.test.ts` 500 test.** `mockRejectedValueOnce` on `list` on the singleton repo is sound, but `vi.spyOn` is never restored (`vi.restoreAllMocks` is absent). The singleton is reset by `resetMemoryJobs()` each test, so no leak. OK.
- **E5 (low) page tests.** There is no test for the `fieldset disabled` double-submit guard, the 401 session-expired message, or deleting while editing the same job (`page.tsx:53`).
- **E6 (low) TDD evidence.** The commit order is RED, GREEN, REFACTOR, as stated. The evidence files exist at `evidence/p3/tdd/issue-10-job-center/`. I did not check that the RED output fails for the intended reason; spot check recommended.

## A - Architecture

- **A1 (low)** Reuses `withUser`, `readJson`, `ok`/`fail`, `isUuid`, `isHttpUrl`. The repository follows the same memory/supabase pattern as `ProfileRepository`. No new dependencies. Good.
- **A2 (low) `getJobRepository` creates a Supabase client and `SupabaseJobRepository` per request. The `sessionUserId` check is a fine defense in depth.
- **A3 (low) migration numbering and `job_requirements`.** The migration creates only `target_jobs`, and the migration comment explains `job_requirements` comes in 0011. `database-schema.md:34` lists both tables under 0010. Update the doc (see C2).
- **A4 (low) `src/app/jobs/useJobs.ts`.** The hook data flow is clean: fetch in an effect with a `cancelled` flag, no fetch during render. It does not refetch after a mutation, so stale data from another tab persists (L3).

## R - Risk

Checked against SA1-SA8.

- **R1 (SA1, ok).** `userId` comes only from `getCurrentUser()` via `withUser`. The body `userId`, `id` and `requirements` are never read (validators build the value from fixed keys, and `buildJob` takes `id` from the server).
- **R2 (SA2, ok with caveats).** Every repository query filters on `user_id` in the Supabase implementation (list, get, update, delete, insert via `user_id: userId`). In the service, `update` and `remove` always pass `user.id`. Another user's id cannot leak through update or delete: the memory repo is keyed by `userId`, and the Supabase update/delete have `.eq("id").eq("user_id")` plus RLS `using`. Caveat: the proof is a mock (E1) and the unrun SQL script.
- **R3 (medium) `supabase/tests/rls_jobs.sql`, reading it (cannot run).**
  - Plan flow is sound: the `begin`, insert into `auth.users`, `set local role authenticated`, `set_config('request.jwt.claims', ..., true)`, and a final `rollback`.
  - `raise exception 'FAIL:...'` inside the nested `begin ... exception when insufficient_privilege or check_violation` is not swallowed, because the raise is P0001. That is correct.
  - RLS violations on insert raise 42501, which is `insufficient_privilege`, so the Bob-insert check is correct.
  - **Gaps:**
    1. Direct `insert into auth.users (id, email)` may fail on some Supabase versions because of NOT NULL columns, or may fire a trigger. This is the risk with an unrun script. Use the same pattern as `supabase/tests/rls_isolation.sql` and confirm it matches.
    2. There is no test that Bob cannot move a row to himself (`update ... set user_id` on his own row to Alice) or take over Alice's row.
    3. There is no test of the length limits (title over 150, url over 2000, description over 20 000) or the `unique (id, user_id)` constraint. Only the URL scheme and blank title are tested.
    4. After `reset role; set local role anon`, `reset role` may fail if the session role in the SQL editor is not the original login role. It likely works as `postgres`.
  - Fix: add the missing cases, and mark the script clearly as unrun everywhere it is referenced.
- **R4 (low) migration 0010 vs `docs/database-schema.md`.**
  - Grants and policies match the conventions: one policy per operation, `to authenticated`, `(select auth.uid())`, `revoke all ... from anon, authenticated` then grant to `authenticated`, and `user_id not null default auth.uid()` with cascade. Same as 0001.
  - Check constraints match the TS limits (title 1-150 after btrim, company 150, url 2000 and `^https?://`, description 20 000). The title check trims in SQL, but the app also stores the trimmed value. The SQL URL regex is `~*` (case-insensitive), matching `isHttpUrl` (`/i`).
  - `updated_at` has no trigger. The app sets it in `update()` (Supabase only), so direct SQL updates leave it stale. Fine, but note it.
  - The index is `(user_id, created_at desc)`, which AC12 describes as "an index on user_id". The composite index covers it.
- **R5 (low) SA3 and DoS.** `readJson` reads the whole body into memory before checking the size when `content-length` is absent (chunked). This is a pre-existing helper. `maxLength` attributes exist on the title and company inputs only (not URL, not description). Server limits apply anyway.
- **R6 (low) XSS and links.** The description is rendered in `<pre>` as text. The URL is rendered in an `href`, and the server enforces `^https?://` (validated at write, and SQL check). Because stored data goes through the same check, `javascript:` cannot be stored. Add `rel="noopener noreferrer"`: it is present. Good.
- **R7 (low) CSRF on DELETE.** `DELETE` has no JSON content-type check, because it has no body. Cross-site DELETE needs a CORS preflight, which is not granted, so this is fine. Worth a one-line comment.
- **R8 (low, SA7) errors.** The page shows `error.message` or `fields` from the server. Server messages are generic. The Supabase repo throws with the Postgres code only, and `withErrors` logs the message. The log can contain the code only. Good.
- **R9 (medium) accuracy of claims.**
  - The header comment of `supabase.ts` says "UNVERIFIED against a live project" and the migration says "NOT yet applied". Both are honest.
  - The `supabase.ts` comment "RLS restricts every query to auth.uid()" is a design statement, not a verified one. Reword: "RLS is intended to restrict...".
  - AC11 and AC12 are described honestly in `docs/issue-plan.md`.
  - The `jobs.test.ts` name "keeps ... verbatim" overstates (L5).

### Accessibility and page behaviour

- **R10 (low) `page.tsx:81` `fieldset disabled`.** When saving, the focused button becomes disabled and focus is lost to the document body. Keyboard and screen-reader users get no announcement of success. Fix: after save, return focus to the title field or the new row, and use a polite live region ("Job added").
- **R11 (low)** The form error is `role="alert"` (good) but is not associated with the invalid input (`aria-describedby`, `aria-invalid`). Per-field errors are merged into one sentence, so users cannot tell which field failed. Fix: map `error.fields` to the inputs.
- **R12 (low) `page.tsx:127` `li aria-label={job.title}`.** `aria-label` on a list item overrides its content for some screen readers, hiding the company and links. Duplicate job titles give duplicate labels. Fix: use `aria-labelledby` pointing at the h3, or drop the label (E2E uses it as a locator, so update the tests).
- **R13 (low) `useJobs.ts:44-60`** A failed load leaves the form disabled forever, with only "refresh the page". Add a Retry button.
- **R14 (low) `page.tsx:34-37`** Editing a job while another job is being deleted, or clicking Edit on a different job during edit, silently replaces the unsaved form. No unsaved-change warning. Acceptable.

## Verdict: request changes (minor)

Nothing blocks on security: isolation is sound in code, the validators are tight, the SQL limits match the TS limits, and the Supabase path is correctly labelled unverified. Please fix the three medium logic issues (L1, L2, L3), the weak Supabase filter test (E1), and the SQL script gaps (R3) before merge. Everything else is low and can be recorded as follow-ups.

## Findings table

| # | Heading | File:line | Sev | Finding | Suggested fix |
| --- | --- | --- | --- | --- | --- |
| 1 | L | `src/server/services/jobService.ts:72-80` | medium | The 100-job cap is read-then-insert, so concurrent POSTs can exceed it. No DB backing. Also loads all rows to count. | Document as best-effort or add a DB trigger/check. Add `repo.count`. |
| 2 | L | `src/app/jobs/page.tsx:46-51` | medium | Double click on "Confirm delete" sends two DELETEs. The second 404 shows "not deleted" after a success. | Add a `deleting` guard. Treat a client 404 on DELETE as success. |
| 3 | L | `src/app/jobs/page.tsx`, `useJobs.ts` update | medium | Editing a job deleted in another tab gives a 404 error but leaves the form in edit mode with a stale row. | On 404, drop the row and `reset()`. Add a test. |
| 4 | E | `src/server/db/jobs/supabase.test.ts:100-118` | medium | `get` filters are not asserted. The proxy fake cannot tell which query an `eq` belongs to. Removing the `user_id` filter in `get` would pass. | Add a `get` test asserting both filters. Record per-query call chains. |
| 5 | R | `supabase/tests/rls_jobs.sql` | medium | Unrun script. Missing cases: ownership transfer via update `user_id`, length limits, duplicate `(id, user_id)`. The `auth.users` insert may fail on real projects. | Add the cases, align with `rls_isolation.sql`, and keep the "not run" label. |
| 6 | R | `src/server/db/jobs/supabase.ts:2-4` | low | "RLS restricts every query" states design as fact. | Reword to "is intended to". |
| 7 | L | `src/lib/jobs.ts` (`checkOptional`), `jobs.test.ts:115` | low | AC10 says verbatim, but the description is trimmed. The test name overstates. | Rename the test and the AC wording. |
| 8 | L | `src/lib/jobs.ts` limits vs `0010_jobs.sql` | low | UTF-16 vs code points (TS stricter), and JS `trim` vs SQL `btrim` (SQL looser). Both are in a safe direction. | Document it. Add an emoji-boundary test. |
| 9 | L | `src/server/db/jobs/memory.ts:25` | low | Uppercase UUIDs match on Supabase but 404 on memory. | Lowercase ids in the service. Add a test. |
| 10 | L | `src/app/api/jobs/respond.ts:18` | low | Valid 20 000-character descriptions of control characters can exceed 64 KiB and return 413. | Raise the cap to 128 KiB or note it. |
| 11 | E | `src/lib/jobs.test.ts` | low | No tests for `__proto__`, whitespace-only values, or an emoji at the limit. | Add them. |
| 12 | E | `src/app/api/jobs/jobs.test.ts:107` | low | 413 and 415 are only tested on POST. No `content-length` fast-path or PATCH test. | Add a PATCH 415/413 case. |
| 13 | E | `src/app/jobs/page.test.tsx` | low | No tests for failed delete, 401 message, or edit-while-delete. | Add them. |
| 14 | C | `docs/database-schema.md:120`, `docs/api-contracts.md:132` | low | Docs are stale on columns, `updated_at`, and 409/413/415 and the DELETE body. | Update both. |
| 15 | R | `src/app/jobs/page.tsx:81` | low | `fieldset disabled` drops focus. No success announcement. | Restore focus. Add a live region. |
| 16 | R | `src/app/jobs/page.tsx:127` | low | `aria-label` on `li` hides the content for some screen readers. Per-field errors are not tied to inputs. | Use `aria-labelledby`. Map `fields` to inputs with `aria-invalid` and `aria-describedby`. |
| 17 | R | `src/app/jobs/useJobs.ts:44-60` | low | A failed load permanently disables the form. No retry. | Add a Retry button. |
| 18 | C | `src/proxy.ts:11`, `src/app/AppHeader.tsx:10` | low | Minimal and correct edits to Partner A's files. | Note them in the PR for A's review. |
| 19 | A | `src/app/api/jobs/[id]/route.ts:8-31` | low | `params` is awaited before auth. It works but bypasses the standard `withUser` shape. | Optional: extend `withUser` to forward the context. |
| 20 | R | `src/app/api/jobs/[id]/route.ts` DELETE | low | No JSON content-type check on DELETE. It is safe because of the CORS preflight. | Add a comment. |
