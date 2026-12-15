# Resolutions for the independent review of #10 (`issue-10-clear-review.md`)

Written by the writing session (Partner B's Claude Code), 2026-12-13. The review's verdict was
"request changes (minor)" with 20 findings. **Result: 18 fixed, 2 accepted, 0 deferred.**
"Fixed" means changed and checked locally (`evidence/p3/tdd/issue-10-job-center/04-…`); it does
not mean verified against a real Supabase project or on GitHub Actions, neither of which has
happened. Fix commit: see `git log` on `p3/10-job-center` ("fix(jobs): address independent review").

| # | Finding | Resolution | Proof |
| --- | --- | --- | --- |
| 1 | 100-job cap is read-then-insert; list loads every row | **Fixed.** `JobRepository.count()` (Supabase `select count head`) replaces `list()`; migration adds the `target_jobs_limit` trigger with an advisory lock as the hard cap. The app check stays best effort. The trigger is **unrun SQL**. | `jobService.test.ts` (count without list), `supabase.test.ts`, `rls_jobs.sql` (unrun) |
| 2 | Double click on Confirm delete | **Fixed.** In-flight guard in the handler plus disabled buttons; a 404 on DELETE counts as success. | page tests; mutation M1 and M3 caught (`05-mutation-checks.txt`) |
| 3 | Editing a job deleted elsewhere | **Fixed.** On 404 from PATCH the row is dropped, edit mode is left, and the user is told. | page test; mutation M4 caught |
| 4 | Supabase tests could not tell which query an `eq` belonged to; `get` filters unasserted | **Fixed.** The fake records one call list per `from()`; new tests for `get`, `count`, update payload keys, delete, and every method refusing a different user. | `supabase.test.ts` |
| 5 | `rls_jobs.sql` gaps | **Fixed (script only).** Added ownership transfer via `user_id`, all length limits, duplicate id, and the 101st-job cap. The `auth.users` insert follows `rls_isolation.sql`. Still **never run**; the `reset role` behavior in the SQL editor is unverified. | `rls_jobs.sql` |
| 6 | "RLS restricts…" stated as fact | **Fixed.** Reworded to "is intended to". | `supabase.ts` header |
| 7 | "verbatim" overstated (ends are trimmed) | **Fixed.** Test renamed, AC10 and `api-contracts.md` reworded, new test keeps inner whitespace exactly. | `jobs.test.ts` |
| 8 | UTF-16 vs SQL characters; `trim` vs `btrim` | **Fixed (documented).** Explained in `src/lib/jobs.ts` and the migration; emoji-boundary test. | `jobs.test.ts` |
| 9 | Upper-case UUID differs between backends | **Fixed.** Service lower-cases ids; service and route tests. | `jobService.test.ts`, `jobs.test.ts` |
| 10 | Valid description can exceed 64 KiB when escaped | **Fixed.** Cap raised to 128 KiB with the reasoning in code; test posts 20 000 `\u0001` characters. | `jobs.test.ts` |
| 11 | No tests for `__proto__`, whitespace-only values | **Fixed.** Added. | `jobs.test.ts` |
| 12 | 413/415 only tested on POST | **Fixed.** PATCH 415, 400, 413 (declared length and actual size). | `jobs.test.ts` |
| 13 | No page tests for failed delete, 401, edit-while-gone | **Fixed.** Added (9 new page tests). | `page.test.tsx` |
| 14 | Stale `database-schema.md` and `api-contracts.md` | **Fixed.** Both updated, marked unapplied/unverified. These are shared docs: **Partner A must review those two edits.** | `git diff docs/` |
| 15 | Focus lost after save; no announcement | **Fixed.** Focus returns to the title; polite `role="status"` region. | page test |
| 16 | `aria-label` on `li`; merged field errors | **Fixed.** `aria-labelledby` the heading; per-field messages with `aria-invalid` and `aria-describedby` (the summary alert stays). | page tests; mutation M2 caught |
| 17 | Failed load disables the form for good | **Fixed.** "Retry loading" button. | page test |
| 18 | Edits to Partner A's `proxy.ts` and `AppHeader.tsx` | **Accepted.** Kept to one line each; named in the PR draft for Partner A's review. They are not Prettier-formatted, so the CI changed-files format check will flag them once #16 is in the base; reformatting them would add noise to A's files. | PR draft |
| 19 | `params` awaited before `withUser` in `[id]` routes | **Accepted.** `withUser` is Partner A's shared file; the session check still runs before any data access. A follow-up could extend `withUser` to forward context. | comment in route |
| 20 | No comment explaining DELETE without a content-type check | **Fixed.** Comment added. | `[id]/route.ts` |

Also found while fixing, not in the review: the first version of my double-click test could not
fail (`05-mutation-checks.txt` records the surviving mutation and the rewrite).
