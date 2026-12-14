<!-- Independent AI review of local issue #11 (JD requirement extraction), pr-reviewer sub-agent in a separate context,
using the /review-pr V3 agent definition. Blind: told not to read evidence/ or later commits. Range p3/10-job-center...c1fe884.
Saved verbatim (harness indentation removed). AI review, not a human review. Resolutions: issue-11-resolutions.md. -->

AI review (not a human review) of local issue #11 JD Requirement Extraction (`p3/10-job-center...c1fe884`) by pr-reviewer

Blind review: I did not read `evidence/` or any commit after c1fe884. I extracted c1fe884 with `git archive` into `/private/tmp/claude-501/-Users-fiona-Desktop-career-center/65e22311-cf7f-4685-8593-0b198a6a1ffb/scratchpad/v3-pr11/src`, symlinked `node_modules`, and installed nothing. I did not run the E2E suite or the dev server.

## What I ran
- `npx vitest run`: `Test Files 26 passed (26)`, `Tests 370 passed (370)`.
- `npx eslint src`: no output, so clean.
- `npx tsc --noEmit` reported three errors, all of the form `src/app/layout.tsx(11,50): error TS2304: Cannot find name 'LayoutProps'` (also `PageProps` in `login/page.tsx` and `signup/page.tsx`). These are Next-generated global types, which the archive lacks because there is no `.next/types`. They are an artifact of my extraction, not a defect in the diff. I could not confirm a clean typecheck.
- Six mutation probes, described under E. All were reverted. The mutations were made only in the scratch copy.

## C - Context
- Layers are respected.
  - Pure domain logic is in `src/lib/jobRequirements.ts`.
  - `src/server/services/jobRequirementService.ts` is thin.
  - The routes use `withUser`, `readJson`, `getLlmClient` and the shared `respond` helper.
  - `contracts.ts` is untouched, as the spec promises.
- The only Partner A file touched is `src/lib/resumeImport.ts`. It gains two `export` keywords (`collapseSpace`, `findVerbatimQuote`) and no behaviour change. The spec records this as assumption A3.
- Low: `e2e/profile.spec.ts:~` changes `expect(page.getByRole("status")).toContainText("no longer Demonstrated")` to a `.filter({ hasText: ... })` form. This edits a Partner A test outside the #11 scope. It is probably needed because the new `aria-live` regions add more status elements, but the PR should say so. Suggested fix: name it in the PR text.
- The remove route comment says a cross-site DELETE "needs a CORS preflight, which this app never grants". That is the same reasoning as the existing jobs DELETE, so it is consistent.

## L - Logic
Checked each AC against the code.
- **AC1, AC3, AC6, AC8:** met by the code and tests. The 401 comes from `withUser`. A non-UUID job id returns `NOT_FOUND`. A job with no description returns `validation` with `fields.description`.
- **AC2:** `propose` never calls the repository write methods.
- **AC4:** the closing tag is neutralized with `/<\s*\/\s*job_description\s*>/gi`.
- **AC5:**
  - A non-object or missing array returns an error, which the service turns into `AiInvalidOutputError` and the route into 502. The route logs only the validator message, not the model output.
  - Rejection, de-duplication, the 50-proposal cap and `alreadySaved` are implemented.
  - Domain rules hold: `importance` can only be `required` or `preferred`, so `confirmed-gap` can never be proposed. Quotes are returned in the description's own wording.
- **AC7:**
  - The 50-per-job cap, skipping of existing names, and verbatim-quote check against the job's current description are implemented.
  - The body is read with `MAX_JOB_BYTES`, so 413, 415 and 400 follow the existing transport rules.
  - `userId` and `id` in the body are ignored, because the validator rebuilds each item from `name`, `importance` and `sourceQuote`.
- Medium (stale quote on a description edit): `validateRequirementAcceptance` re-checks quotes against the current description, which is good. But after the job's description is edited, already-saved requirements keep their `sourceQuote`, and nothing re-validates it. The PATCH path in `jobService` is unchanged, so a saved `<q>` can quote text that is no longer in the description. This is minor data staleness and not a security problem. Suggested fix: document it as accepted, or clear quotes that no longer match when the description changes.
- Low (not-found race on save): in `src/server/db/jobs/supabase.ts` `addRequirements`, an ownership check runs first, then `insert`. If the job is deleted between the two, the composite FK failure goes to `this.fail("save", error)` and the user gets a generic 500, not 404. The same path turns a concurrent duplicate name (unique index `job_requirements_name_uniq`) into a 500. Both are rare and fail safe. Suggested fix: map Postgres codes `23503` and `23505` to not-found and skipped.
- Low (proposal quality): the name check only needs the name to appear as a whole word, so a 1-character name such as "C" or "R" passes if the description contains that token. This is safe but noisy. Suggested fix: not needed now.
- Low (UI stale state): `src/app/jobs/useRequirements.ts` `remove` does not refresh open proposals. A proposal flagged `alreadySaved` stays disabled after the user removes that saved requirement, until they click Find again. Suggested fix: recompute `alreadySaved` from `job.requirements` at render time.

UI-state checklist for the new panel (`RequirementsPanel.tsx`, `useRequirements.ts`):
- **Double activation on Find:** the button is disabled during the request and `busy.current` guards it. The test "does not send a second request while the first is in flight" passes. See the E finding: that test does not exercise the ref guard.
- **Double activation on Save:** the same `busy` guard. No test sends a double click on Save. I did not find one.
- **Double activation on Remove:** `removingId` state disables all Remove buttons. A 404 is treated as success. The test "removes a saved requirement, and treats one already gone as removed" covers the 404 case.
- **401:** `failureMessage` returns a session-expired message. I did not find a #11-specific test for 401 on find or save. The existing "explains an expired session" test covers the load path only.
- **404 on save or find (job deleted elsewhere):** the server message is shown in an error with `role="alert"`. No test.
- **500 and 502/503 on find:** a generic message is shown. 502 and 503 are tested at the route level, but I did not find a component test for each. The component test "keeps the selections and shows an error when saving fails" covers the retry path for save.
- **Retry after failure:** selections stay on screen. Tested.
- **Data changed elsewhere:** proposals are not invalidated when the description is edited. Save then sends a quote that no longer matches, the server answers 400 with a per-field message, and the user sees it. No test.
- **Keyboard and screen reader:**
  - Proposals use real checkboxes with labels.
  - The importance select has an `aria-label`.
  - The status region is `aria-live="polite"`.
  - Errors use `role="alert"`.
  - Focus is not moved after Save or Remove, so a keyboard user loses their place when the clicked row disappears. No test. Suggested fix: move focus to the Requirements heading or the next row after removal.

## E - Evidence
The test suite is broad and passes. 370 of 370 tests pass.

Mutation probes. Each is a small change and whether a test caught it:
1. **De-duplication on accept** (`if (known.has(key))` replaced by `if (false)`): caught by 2 tests, including "persists across reads, survives a job edit, and is skipped when repeated".
2. **Closing-tag neutralization** (regex replaced by `/ZZZZ/gi`): caught by 2 tests in `buildRequirementsPrompt (AC4)`.
3. **Verbatim-quote check on accept** (`if (!sourceQuote)` replaced by `if (false)`): caught by 2 tests ("reports per-field errors for name, importance, and quote" and the route-level 400 test).
4. **Proposals start unticked** (`selected: false` to `true`): caught by 3 component tests. This is the key SA4 behaviour, and it is well guarded.
5. **Whole-word match (SURVIVED).** In `src/lib/jobRequirements.ts:118` I removed the trailing `(?![A-Za-z0-9])`. The full test file still reported `Tests  27 passed (27)`. The test "matches names case-insensitively on whole words only" (`src/lib/jobRequirements.test.ts:94`) only checks the leading boundary (`Script` inside `typescript`). A requirement "Java" would be accepted for "JavaScript", which violates AC5 and assumption A1. Fix: add a case such as description "JavaScript" with proposed name "Java" and expect rejection.
6. **Find guard (SURVIVED).** I removed `if (busy.current) return;` from `find`. All 30 tests in `src/app/jobs/page.test.tsx` still passed. The "does not send a second request" test only passes because the button is disabled after re-render (`await waitFor(() => expect(button).toBeDisabled())`). It cannot detect a missing ref guard. This is low severity because the disabled button covers the user path.

Other points:
- Weaker spots in the evidence are the missing tests for a 401, a 404 and a double activation on Save, listed in the UI-state checklist above.
- The Supabase repository and the RLS script are not run against a real project, which the spec admits (AC10, AC11). They are tested against a mocked client only.
- RED to GREEN to REFACTOR commit order is correct: `6f0534a test(jobs): RED` precedes `adb195c feat(jobs): GREEN` and `26ba6ab refactor(jobs)`.
- I did not open the `evidence/` files, so I do not judge their claims.
- The E2E spec adds a flow (find, select, save, reload, remove, and a reload before saving shows nothing). I read it but did not run it.

## A - Architecture
- No new dependency is added, and none is needed. The `anthropic` provider is unchanged and still fails closed.
- The `jd-extraction` task is added to `JsonCompletionRequest`, and the fake answers it deterministically. The fake's skill finder is factored into a shared `findSkillLines`, which is reasonable.
- The repository interface gains `addRequirements` and `removeRequirement` in the memory and Supabase implementations.
- `0011_job_requirements.sql` follows the project pattern: composite FK on `(target_job_id, user_id)` with cascade, check constraints, a unique index on `lower(btrim(name))`, an advisory-lock trigger for the 50-per-job cap, RLS with the four `(select auth.uid()) = user_id` policies, and `anon` revoked.
- The application's `normalizeSkillName` (`trim().toLowerCase()`) matches the DB `lower(btrim(name))` for ASCII. Unicode case folding in JS and Postgres could differ in edge cases. Low and unverified.
- Low (embedded query size): the Supabase `COLUMNS` string now embeds `job_requirements(...)` into every job read, so `list` returns up to 100 jobs x 50 requirements. This is acceptable now, but worth watching.

## R - Risk
- **SA1:** user id comes from `withUser` only. The service receives `user`, and repository calls pass `user.id`. The Supabase repository adds `.eq("user_id", userId)` and `assertSessionUser`. Met.
- **SA2:** 404 is returned for another user's job, and a route test covers it. The RLS script has Bob unable to touch Alice's rows, including a count check. It has not been run. SQL review only: the policies and the FK look correct.
- **SA3:** validators have length limits and a transport size cap.
- **SA4:** AI output is validated, proposals start unticked, only selected items are saved, and the save path re-validates the quote against the stored description (a client cannot save an arbitrary quote).
- **SA5:** the description is wrapped in `<job_description>` tags, a closing tag is neutralized, and an injection fixture test exists. Residual risk is the documented one (A5): an injected sentence that is itself in the description can still be proposed, but the user must tick it.
- **SA6, SA8:** no secrets or new packages seen.
- **SA7:** errors are generic. `[jd-extraction] invalid AI output:` logs only the validator message. I checked that the route does not return or log the raw model output.
- **No rate limit on the new AI route.** This is already an open item in `docs/security.md` and applies before any paid provider is enabled. No fix needed in this PR beyond keeping that item open.
- Low (prompt heading): `title` and `company` are interpolated into the prompt's user line, with `"`, `\r` and `\n` replaced. The user can only affect their own extraction, so impact is limited to their own results.

## Not verified
- Supabase behaviour: the migration, RLS script, trigger and cap were never applied or run. The real PostgREST embed query for `job_requirements` is untested.
- The Playwright E2E suite, the dev server and a production build were not run.
- A clean `npm run typecheck`, because the extracted archive lacks the Next-generated types.
- Coverage numbers for AC15 (80 % of new code), because I did not run `test:coverage`.
- Anything involving a live model, GitHub or the network.
- Focus and screen-reader behaviour in a real browser. Judged from markup only.

## Verdict
**Approve with changes.** The core safety properties (AI as proposal, unticked defaults, server-side re-validation, user isolation) are implemented and well tested. Changes to make before merge are the one surviving trailing-boundary mutation (finding 1) and, ideally, the missing UI-state tests (finding 4).

| # | Heading | File:line | Severity | Finding | Suggested fix |
|---|---|---|---|---|---|
| 1 | E | `src/lib/jobRequirements.ts:118`, `src/lib/jobRequirements.test.ts:94` | medium | Removing the trailing `(?![A-Za-z0-9])` still passes all 27 tests. "Java" would be accepted for "JavaScript", against AC5 and assumption A1. | Add a test with a name that is only a prefix of a longer word, and expect rejection. |
| 2 | L | `src/server/services/jobRequirementService.ts` (`accept`) and `jobService` update path | medium | Saved requirement quotes are not re-checked when the job description is edited, so a saved `<q>` can show text no longer in the description. | Document as accepted, or drop non-matching quotes on description change. |
| 3 | E | `src/app/jobs/page.test.tsx:368`, `src/app/jobs/useRequirements.ts` (`find`) | low | Removing `if (busy.current) return;` still passes all 30 tests. The test relies on the disabled button, not the ref guard. | Fire two clicks before the first re-render (for example `fireEvent.click` twice in one `act`) and assert one POST. |
| 4 | E | `src/app/jobs/page.test.tsx` | low | No #11 test for 401 or 404 on find or save, double activation on Save, or a stale proposal after the description is edited. | Add component tests for those cases. |
| 5 | L | `src/server/db/jobs/supabase.ts` (`addRequirements`) | low | A job deleted between the ownership check and the insert, or a concurrent duplicate name, gives a generic 500, not 404 or skipped. | Map Postgres `23503` and `23505` to not-found and skipped. |
| 6 | L | `src/app/jobs/useRequirements.ts` (`remove`, `alreadySaved`) | low | Open proposals keep `alreadySaved` after the saved requirement is removed. | Compute `alreadySaved` from `job.requirements` at render time. |
| 7 | L | `src/app/jobs/RequirementsPanel.tsx` | low | No focus management after Remove or Save, so keyboard users lose their place when the clicked row disappears. | Move focus to the heading or the next row. |
| 8 | C | `e2e/profile.spec.ts` | low | A Partner A test is edited to cope with extra status regions, and this is not called out. | Mention it in the PR text. |
| 9 | R | `/api/jobs/:id/extract-requirements` | low | No rate limit on the new AI route. | Keep the existing open item in `security.md` until a paid provider is enabled. |
