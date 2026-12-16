AI security review (not a human review) of branch `p3/21-final-delivery`, range `db3bf85...07a227c` (head `07a227c`) by security-reviewer

This review was written by an AI. It does not replace the other partner's human review, and it is not a penetration test.

## Scope and what I did

- **Changed files.** 28 files changed. The source changes are in:
  - `src/app/resume-import/page.tsx`
  - `src/app/resume-import/page.test.tsx`
  - `src/app/profile/{page.tsx, page.test.tsx, SkillItem.tsx, useProfile.ts, useLeaveGuard.ts (new)}`
  - `e2e/profile.spec.ts`
  - `e2e/resume-import.spec.ts`
  
  The rest is evidence under `evidence/p3/final-revise/` and `evidence/p3/tdd/final-*`.
- **Nothing else changed.** `git diff --stat` for `src/app/{jobs,gap-analysis,portfolio,planner,applications}`, `src/server`, `src/lib`, `supabase` and `.github` returns nothing. Partner B's feature areas, the API routes, the validators, the migrations and the workflows are untouched.
- **Scratch copy.** I extracted the head with `git archive 07a227c | tar -x -C %TEMP%\cc-secrev-07a227c`. I added a temporary directory junction `node_modules` pointing to `E:\career-center\node_modules` and ran the checks there.
- **Cleanup.** I removed the junction alone with `cmd /c rmdir <junction>` (not recursive) and confirmed that `E:\career-center\node_modules` was intact (339 entries). Then I checked the scratch folder for any remaining links (none) and deleted it. I installed no packages and made no network or LLM calls.
- **Repository untouched by me.** I made no writes inside `E:\career-center`.
- **Unexpected working-tree changes.** The working tree was clean at session start. At the end, `git status` showed 4 modified files:
  - `docs/openai-demo-provider.md`
  - `docs/security-review.md`
  - `docs/security.md`
  - `evidence/p3/final-qa/README.md`
  
  They are timestamped 2026-12-15 04:14:45 and were made by another process, not by this review. They are uncommitted, outside the reviewed range, and not reviewed here, apart from a note under O3.

### Commands run (real output)

Secret scanner, run on the 28 changed files of the extracted head:
```
secret-scan: 28 file(s) clean
exit=0
```

Vitest on `src/app/resume-import/page.test.tsx`, `src/app/profile/page.test.tsx`, `src/app/api/resume-import/resume-import.test.ts` and `src/lib/resumeImport.test.ts`:
```
 Test Files  4 passed (4)
      Tests  81 passed (81)
```

**Mutation 1.** In the scratch copy only, I reverted `selected: false,` to the old `selected: !s.alreadyInProfile,` in `src/app/resume-import/page.tsx`:
```
     × selects no proposal automatically, including Demonstrated ones with a quote
     × saves nothing when Add is pressed before anything is ticked
     × saves exactly the proposals the user ticked, and nothing they left unticked
     ...
      Tests  8 failed | 5 passed (13)
```

**Mutation 2.** In the scratch copy only, I disabled `document.addEventListener("click", onClick, true);` in `useLeaveGuard.ts`:
```
       × asks before following an internal link, and Cancel keeps the draft
       × also guards links outside the page, such as the main navigation
       × keeps the draft open and guarded when Save is refused by validation
       × asks before internal navigation when a submitted edit failed to save
       × also asks when evidence is typed but not yet added
       × also asks when a new skill name is typed but not yet added
      Tests  6 failed | 21 passed (27)
```

Both protections are enforced by a specific line, and tests fail without that line.

## Focus questions

### 1. Does opt-in stop a planted, verbatim-quoted Demonstrated claim from being saved with one click?

Yes, in the shipped UI. `src/app/resume-import/page.tsx:105` sets `selected: false,` for every row. The old default was `selected: !s.alreadyInProfile`. `onAccept` filters `(rows ?? []).filter((r) => r.selected)` (line 122). With nothing ticked, it stops at `setError("Tick at least one skill to add.")` (line 124) and sends no request; the test "saves nothing when Add is pressed before anything is ticked" covers this. Saving a planted claim now needs a deliberate tick on that row plus Add.

The other protections are unchanged:
- Validation: `validateExtraction(raw, text, profile)` checks the verbatim quote.
- Server-side rule that Demonstrated requires evidence: `validateResumeAcceptance`, `src/lib/resumeImport.ts:281`.
- Confirmed-gap is refused: `src/lib/resumeImport.ts:273`.
- Existing skills are not overwritten: `applyAcceptedSkills`, reported back as `skipped`.

**Residual risk.** A planted row still appears with status Demonstrated and its quote already filled in. A user who ticks it accepts the planted claim. This is the remaining part of the open item, and it is a decision for both partners (O1).

### 2. Are there other paths where an AI proposal is saved without explicit selection?

- **Other UI.** I found none. The only callers of `/api/resume-import/accept` are in `src/app/resume-import/page.tsx`. Other references to resume import are navigation links only: `src/app/interview/page.tsx:222`, `src/app/page.tsx:19` and `src/app/AppHeader.tsx:10`. There is no "select all" control.
- **Server.** `src/app/api/resume-import/accept/route.ts:9` (`const accepted = validateResumeAcceptance(body.value);`) is stateless. It accepts any user-authored list and does not check that it came from an extraction, or that the Demonstrated evidence is a verbatim quote. This is not a new path for AI output. The authenticated user supplies the request body, which is equivalent to typing the skill on the Profile page. The route requires a session (`withUser`) and a JSON content type (`readJson` → `assertJsonRequest`, `src/server/http.ts:38`). Explicit selection is necessarily enforced on the client; noted as O2 for information.

### 3. Does the navigation guard add risk?

- **Open redirect.** No. `useLeaveGuard.ts` never navigates. It only calls `event.preventDefault()` when `window.confirm` returns false. Next.js does the actual navigation, and `node_modules/next/dist/client/app-dir/link.js:326` (`if (e.defaultPrevented) {`) confirms that Next honours the cancellation.
- **Untrusted links.** User-supplied evidence URLs are rendered as `<a href={ev.url} target="_blank" rel="noreferrer">` (`SkillItem.tsx:152`). They are http(s) only (`evidenceUrlError`, `profileRules.ts:52`), and the guard skips them because of `anchor.target !== "_self"`. Cross-origin links are skipped (`url.origin !== window.location.origin`) and rely on `beforeunload`.
- **Data in prompts.** No profile data appears in the prompts. Both prompt strings are constants: `DRAFT_PROMPT` and `FAILED_SAVE_PROMPT` (`page.tsx:31-32`).
- **Event handling.** The capture-phase listener is added only while `navigate !== null` and removed in the effect cleanup. It does not stop propagation.
- **Minor fail-open.** `new URL(anchor.href, window.location.href)` (`useLeaveGuard.ts:22`) would throw on a malformed same-page href. The listener would error and navigation would go ahead without a prompt. This is a usability problem, not a security one (O4).
- **Coverage gaps.** Back/Forward and programmatic `router.push` are not covered. The code comment documents this.

## SA1 to SA8

- **SA1 Identity from session only: NOT APPLICABLE (no change).** The diff only touches client code. The accept route still uses `withUser(async (user, request) =>` (`accept/route.ts:5`). Its comment reads "Only `skills` is read; a userId in the body is ignored." (line 8).
- **SA2 Isolation: NOT APPLICABLE.** There are no new queries, tables or routes. Supabase RLS remains unverified in this repository, as before.
- **SA3 Input validated: PASS (unchanged).** `readJson(request, 256 * 1024)` (`accept/route.ts:6`) and `validateResumeAcceptance` cap the list at 100 items, check name length and evidence length, and reject confirmed-gap (`resumeImport.ts:247-283`). The new client fields are bounded by the existing `maxLength={100}` and `maxLength={1000}`.
- **SA4 AI output validated and confirmed: PASS, with a residual risk.**
  - Opt-in is enforced at `page.tsx:105` and tested; mutation 1 shows the tests catch a revert.
  - There is still no `confirmed-gap` option: `STATUS_OPTIONS: ProposedStatus[] = ["demonstrated", "self-reported", "unknown"]` (`page.tsx:17`), with the server refusal at `resumeImport.ts:273`.
  - Residual risk: a planted Demonstrated row is shown with its status and quote already filled in (O1).
- **SA5 Untrusted documents: PASS (unchanged).** An injection fixture exists: `INJECTION_RESUME` in `src/lib/fixtures/resumes.ts`. It is used in `src/lib/resumeImport.test.ts:207` ("an injected instruction cannot produce a confirmed gap or invented evidence") and in `src/app/api/resume-import/resume-import.test.ts:162`. Gap: the new opt-in component tests use the benign fixture, not the injection fixture (O5).
- **SA6 No secrets: PASS.** The scanner reported `secret-scan: 28 file(s) clean`. A manual grep of the evidence diff found no email addresses, keys or injected instructions. User paths are redacted, as in `'C:\Users\<user>\AppData\Local\Temp\cc-cli-mwqX1l\node_modules'`.
- **SA7 Safe errors: PASS.** The new messages are fixed client-side strings. The server error handling is unchanged.
- **SA8 Dependencies: NOT APPLICABLE.** `package.json` and `package-lock.json` are not in the diff. I did not run `npm audit`, because it needs the network.

## Other findings

- **O1 (medium): the injection residual risk is reduced but not closed.**
  - The planted row can still be saved with one tick plus Add, and it arrives with status Demonstrated and its quote already filled in: `status: s.suggestedStatus,` and `evidence: s.evidenceQuote ?? "",` (`page.tsx:107-108`).
  - Suggested fix: record the partners' risk decision. Optionally, flag quotes that look like instructions, or ask the user to confirm Demonstrated rows on their own.
- **O2 (low, information): the accept endpoint cannot prove selection.**
  - The server cannot tell a ticked AI proposal from any user-authored skill. This is by design.
  - Suggested fix: none needed. If wanted, document that explicit selection is a client-side control.
- **O3 (low, documentation): the committed `docs/security.md` is out of date.**
  - At `07a227c`, `docs/security.md:66` still says proposals are "**pre-selected** (`src/app/resume-import/page.tsx`: `selected: !s.alreadyInProfile`)", which is no longer true.
  - An uncommitted working-tree edit, made by another process during this review, updates this wording. It is not reviewed here.
  - Suggested fix: commit a reviewed update of the open-item row.
- **O4 (low): the leave guard fails open on a malformed href.**
  - `const url = new URL(anchor.href, window.location.href);` (`useLeaveGuard.ts:22`) can throw on a malformed same-page href. The prompt is then skipped (fail-open), with no security impact.
  - Suggested fix: wrap the call in try/catch and treat a failure as "not internal".
- **O5 (low, tests): no UI test with the injection fixture.**
  - No component or E2E test runs `INJECTION_RESUME` through the Resume Import page to show that the planted row arrives unticked.
  - Suggested fix: add one test that feeds the injection fixture through the fake LLM and asserts that every checkbox is unticked.

## Not verified

- Remote CI and CodeQL at this head. The commits are local; I did not run GitHub checks.
- E2E (Playwright). I did not run it; the committed evidence in `evidence/p3/final-revise/04*.txt` is untrusted data and I did not reproduce it.
- Behaviour against a real Supabase project (RLS, auth), and the deployed Vercel build.
- The live OpenAI provider, and whether a real model would quote planted text.
- Real browser `beforeunload` and `confirm` behaviour. I only checked it in jsdom.
- `npm audit`, which needs the network.
- The 4 uncommitted doc and evidence changes in the working tree.

## Verdict

**Approve with changes.** The opt-in mitigation does what the spec says, it is enforced on one line, and the tests would catch a regression. The navigation guard adds no open-redirect, data-leak or untrusted-link risk. Partner B's areas are untouched. The required change is to commit the corrected `docs/security.md` open-item text (O3) and record the partners' risk decision on O1. O4 and O5 are optional.

| # | SA / topic | file:line | Severity | Finding | Suggested fix |
| --- | --- | --- | --- | --- | --- |
| O1 | SA4/SA5, OWASP A04 | `src/app/resume-import/page.tsx:107-108` | Medium | A planted Demonstrated claim still arrives with its status and quote filled in; one tick plus Add saves it. | Record the partners' risk decision; optionally flag instruction-like quotes or require a separate confirmation for Demonstrated. |
| O2 | SA4, OWASP A04 | `src/app/api/resume-import/accept/route.ts:9` | Low (information) | The stateless accept endpoint cannot prove that items came from an extraction or were explicitly selected; selection is a client-side control. | None required; document it. |
| O3 | Documentation, SA4 | `docs/security.md:66` (at `07a227c`) | Low | The committed open-item text still says proposals are "pre-selected". | Commit a reviewed update (one is pending uncommitted in the working tree). |
| O4 | Robustness of the navigation guard | `src/app/profile/useLeaveGuard.ts:22` | Low | `new URL(anchor.href, …)` can throw on a malformed href, so the prompt is skipped (fail-open). | Wrap it in try/catch and treat a failure as not internal. |
| O5 | SA5 tests | `src/app/resume-import/page.test.tsx` (new opt-in tests) | Low | The opt-in tests use the benign fixture; no UI-level test uses `INJECTION_RESUME`. | Add a test that the injection fixture's planted row renders unticked. |

Relevant files:
- `E:\career-center\src\app\resume-import\page.tsx`
- `E:\career-center\src\app\profile\useLeaveGuard.ts`
- `E:\career-center\src\app\profile\page.tsx`
- `E:\career-center\src\app\profile\SkillItem.tsx`
- `E:\career-center\src\app\api\resume-import\accept\route.ts`
- `E:\career-center\src\lib\resumeImport.ts`
- `E:\career-center\docs\security.md`
