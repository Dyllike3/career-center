# Resolutions for the independent reviews of #11

Reviews (verbatim, blind, separate contexts, `/review-pr` V3 agent definitions, range `p3/10-job-center...c1fe884`):
`issue-11-pr-reviewer.md` (9 findings) and `issue-11-security-reviewer.md` (8 findings). Both: approve with changes.
**17 findings: 10 fixed, 4 accepted, 3 deferred** (counting detail at the end). "Fixed" means changed and checked locally
(`evidence/p3/tdd/issue-11-jd-extraction/04-mutation-checks.txt`, `05-after-review-fixes.txt`); it does not mean verified against a
real Supabase project or on GitHub Actions. Written by the writing session (Partner B's Claude Code), 2026-12-13.
Before fixing, I reproduced the two "surviving mutation" claims myself (27/27 and 30/30 tests still passed).

| # | Source | Finding | Resolution |
| --- | --- | --- | --- |
| 1 | pr 1 (medium) | Dropping the trailing word boundary in `mentions()` survives (Java accepted for JavaScript) | **Fixed.** Test added; mutation M1 now caught. |
| 2 | pr 2 (medium) | Saved quotes are not re-checked after the description is edited | **Accepted.** Documented in `docs/api-contracts.md`. New saves are always checked; clearing old quotes would need a new repository write on every edit. Revisit if it confuses users. |
| 3 | pr 3 | Removing the `busy` ref guard in `find` survives; test relied on the disabled button | **Fixed.** New test fires two clicks before re-render; mutation M2 caught. |
| 4 | pr 4 | Missing UI-state tests (401/404, double Save, stale proposal) | **Fixed.** Added: Save 401 keeps selections, find 404, double Save sends one request, stale `alreadySaved`, focus. (401 on *find* was already covered by the `it.each`; the reviewer missed it.) |
| 5 | pr 5 | Job deleted between ownership check and insert, or duplicate name, gives 500 | **Fixed for FK `23503`** (returns not found; test; mutation M5 caught). Duplicate `23505` and cap `23514` still give a generic 500: see #15. |
| 6 | pr 6 | `alreadySaved` stays stale after Remove | **Fixed.** Derived from the job's current requirements at render time; test. |
| 7 | pr 7 | No focus management after Save/Remove | **Fixed.** Focus moves to the Requirements heading; test; mutation M4 caught. |
| 8 | pr 8 | Edit to Partner A's `e2e/profile.spec.ts` not called out | **Fixed.** Named in the PR draft (and in `02-green.txt`). |
| 9 | pr 9 / sec 1 | No rate limit on the AI route | **Deferred.** Already an open item in `docs/security.md`; required before the paid provider is enabled. The `anthropic` provider still fails closed. |
| 10 | sec 2 | Tag neutralizer misses `</job_description foo>` | **Fixed.** Any `<job_description` / `</job_description` prefix is neutralized; test; mutation M3 caught. |
| 11 | sec 3 | Title and company sit outside the data block | **Fixed.** They are inside the block and neutralized. |
| 12 | sec 4 | Route-level injection test is vacuous with the fake LLM | **Fixed.** New route test uses a hostile model (planted names, `confirmed-gap` importance, invented quote, Java vs JavaScript) and asserts everything is rejected and nothing saved. |
| 13 | sec 5 | Very short or common names pass the grounding check | **Accepted.** The user must tick each item; a minimum length would also block real names such as "Go" or "C". |
| 14 | sec 6 | `rejected[].name` returns model-chosen text | **Accepted.** Capped at 100 characters, rendered as escaped text; the UI shows only a count. Useful for API consumers and tests. |
| 15 | sec 7 | Unique-name or cap race gives a 500 for the whole batch | **Accepted** (the FK case is fixed, see 5). The service pre-checks both; the race needs a real database to test. Revisit with #5. |
| 16 | sec 8 | RLS script never run | **Deferred.** Needs a Supabase test project (#5, Partner A). |

Counting: 17 findings (pr-reviewer 9, security-reviewer 8) in 16 rows, because the missing rate limit is raised by both
(row 9). **Fixed 10** (rows 1, 3, 4, 5, 6, 7, 8, 10, 11, 12), **accepted 4** (rows 2, 13, 14, 15), **deferred 3** (row 9 counts
as two findings, row 16). The pr-reviewer also noted it could not confirm a clean `tsc` in its extract because Next's
generated types were absent; that is an artifact of `git archive`, not a finding. `npm run typecheck` passes in the worktree.
