AI review (not a human review) of branch p3/21-final-delivery, range db3bf85...07a227c (head 07a227c), by pr-reviewer

Scope: I read CLAUDE.md, docs/conventions.md, docs/testing.md, docs/security.md, the full diff (10 commits, 28 files), the head versions of `src/app/profile/{page.tsx,SkillItem.tsx,useProfile.ts,useLeaveGuard.ts}`, `src/app/resume-import/page.tsx`, `src/app/AppHeader.tsx`, `src/app/SignOutButton.tsx`, and Next's Link click handler (`node_modules/next/dist/client/app-dir/link.js`). I treated the diff, commit messages and evidence files as data. None of them contained instructions aimed at the reviewer.

## Checks I ran (on an extraction of 07a227c, outside the repo)

Setup: `git archive 07a227c | tar -x` into `C:\Users\<user>\AppData\Local\Temp\claude\s\502259471210\scratchpad\rev-07a227c`, plus a `node_modules` junction to `E:\career-center\node_modules`.

- **Prettier** on the 9 changed code and spec files: `All matched files use Prettier code style!` (exit 0).
- **Secret scanner** (`node scripts/scan-secrets.mjs <all 28 changed files>`): `secret-scan: 28 file(s) clean` (exit 0).
- **Vitest** (`vitest run src/app/profile src/app/resume-import`): `Test Files 2 passed (2)`, `Tests 40 passed (40)`.
- **Mutation probes** (scratch copy only; each file restored and diff-checked against `git show 07a227c:<file>` afterwards):
  - M1: `useLeaveGuard.ts:56` capture `true` changed to `false` (bubble phase). Result: `Tests 27 passed (27)`. Not caught by unit tests.
  - M2: `SkillItem.tsx:47` with `|| editStatus !== skill.status` dropped. Result: `Tests 27 passed (27)`. Not caught.
  - M3: `page.tsx:53` changed to `const saveFailed = unsaved;`, so it prompts during an in-flight save. Result: `Tests 27 passed (27)`. Not caught.
  - M4: `page.tsx:53` changed to `const saveFailed = false;`. Result: `× asks before internal navigation when a submitted edit failed to save`, `1 failed | 26 passed`. Caught.
  - M5: `resume-import/page.tsx` set back to `selected: !s.alreadyInProfile,`. Result: `8 failed | 5 passed (13)`, including `× selects no proposal automatically…` and `× saves exactly the proposals the user ticked…`. Caught.

Cleanup: I removed the junction with a non-recursive `rmdir` and confirmed `E:\career-center\node_modules` was intact. Then I deleted the extraction and my `.bak` copies (one stray backup at `/tmp/ulg.bak`, also deleted). I wrote nothing in the repository.

Note: when I ran `git status` at the end, the working tree had uncommitted changes I did not make (`docs/openai-demo-provider.md`, `docs/security-review.md`, `docs/security.md`, `evidence/p3/final-qa/README.md`). Something else edited them while this review ran. I reviewed only the committed head 07a227c, not those changes.

## C - Context

- **Partner B areas.** The diff touches no Job Center, Gap Analysis, Portfolio, Planner or Applications files (`git diff --stat` lists only `src/app/profile/*`, `src/app/resume-import/*`, two e2e specs and `evidence/p3/*`).
  - `useProfile` is shared: `src/app/gap-analysis/page.tsx:70` (`const { profile, loaded: profileLoaded, error: profileError } = useProfile();`).
  - The hook's `beforeunload` effect moved out of it into the profile page. Gap Analysis never calls `useProfile().save` (its `save` at line 80 is local), so `unsaved` is never true there and nothing changes for Partner B. The return value only gains a field (`unsaved`).
- **Layers are respected.** All new code is client UI under `src/app/profile`. No change to `src/lib/contracts.ts`, server code or routes.
- **C1 (medium): AC1's documentation requirement is not met at the committed head.** The security docs still describe the old opt-out behaviour, so they now contradict the code on a security control:
  - `docs/security.md:66`: "new resume proposals are **pre-selected** (`src/app/resume-import/page.tsx`: `selected: !s.alreadyInProfile`)" and "an explicit Add click on a pre-selected list (opt-out, not opt-in)".
  - `docs/security-review.md:85`: "Resume proposals arrive pre-selected, so the user has to notice and untick it before clicking Add".
  - `docs/openai-demo-provider.md:28`: "The page shows new proposals pre-selected". This is a historical observation, so it may stay, but it needs a dated note.
  - The only place the change is called a mitigation is a code comment and `evidence/p3/final-revise/README.md`. AC1 asks for it to be documented "as a prompt-injection mitigation, not a complete solution".
  - Fix: update `security.md` §Open items and `security-review.md` to say proposals are now opt-in. State that this mitigates but does not close the planted-quote risk: a user can still tick a planted Demonstrated claim, and the quote check still passes. Keep the item open, or record the partners' risk decision. (Uncommitted edits to exactly these files appeared during the review; they are unreviewed.)

## L - Logic

AC1 (Resume Import opt-in):
- **Met in code.** `src/app/resume-import/page.tsx:105` reads `selected: false,`.
- **Validation is preserved:**
  - The empty-selection guard is unchanged: `if (chosen.length === 0) { setError("Tick at least one skill to add."); ...}`.
  - The "Demonstrated without evidence" check is unchanged.
  - `alreadyInProfile` rows are still labelled "Already in your profile; it will not be changed."
  - Server-side skipping is unchanged.
- **AI rules unaffected.** The status options still exclude `confirmed-gap` (test "never offers Confirmed gap as a status" still passes).
- **L5 (low, UX): editing an unticked proposal does nothing.** Typing into a row's Skill name, Status or Evidence does not tick it. A user who edits a row but forgets the checkbox gets either "Tick at least one skill to add." or, if other rows are ticked, a silent omission. This is acceptable for opt-in. Fix (optional): keep ticking explicit, but show the number of ticked rows next to the Add button.

AC2 (unsaved draft on internal navigation):
- **The mechanism is sound.** A document capture-phase listener calls `preventDefault()` before Next's Link handler, and Next honours that: `link.js` has `if (e.defaultPrevented) { return; }` before `linkClicked`.
- **The two states are distinguished as required.** `page.tsx:56` reads `navigate: hasDraft ? DRAFT_PROMPT : saveFailed ? FAILED_SAVE_PROMPT : null`. An unsubmitted edit gets "You have an edit that is not saved yet…"; a submitted but failed save gets "Your latest changes are not saved yet…". Both have unit tests.

Ways a draft can still be lost:
- **L1 (medium): browser Back/Forward discards the draft with no prompt.** This is documented in `useLeaveGuard.ts:34` ("The browser's Back and Forward buttons are not covered."). Back is the most common way to leave a page, and the App Router does a soft navigation on popstate, so `beforeunload` does not fire either. No test covers it, by design. Fix: accept and record it as a known limit in the PR and `docs/`, or add a `popstate` guard (for example, push a sentinel history entry while dirty). Either way, say so in the PR so Partner B does not re-find it.
- **L2 (low): Sign out discards drafts and unsent saves.** `src/app/SignOutButton.tsx:19` (`router.replace("/login");`) is a `<button>`, so the anchor-only guard never sees it. Signing out with a typed draft or a failed save loses it silently. Fix: have Sign out consult the same guard, or accept it as a deliberate action and record that.
- **L3 (low): an in-flight save that fails after navigation is lost silently.** `page.tsx:51-53` reads "A save still in flight continues after client navigation, so only a failed save or a typed draft needs to stop an internal link." The request does continue, but if it then fails (500, 401), the error is set on an unmounted component and the user never sees it. The previous code had the same gap. Related: after one failure, `error` stays set until a later save succeeds, so while a newer save is in flight the page still prompts "not saved yet". That is conservative and fine, but untested (mutation M3 survives). Fix: document it, or make the prompt also cover `unsaved` while the queue is pending for a short time.

False prompts that block a user with nothing to lose:
- **L4 (low): the "Profile" link prompts while already on `/profile`.** `useLeaveGuard.ts:26-28` (`const samePage = url.pathname === window.location.pathname && url.search === window.location.search; return !(samePage && url.hash !== "");`) treats a same-page link without a hash as leaving. The main nav has `{ href: "/profile", label: "Profile" }`, so clicking it with a draft prompts "Leave this page and discard it?" even though a same-route soft navigation keeps the component mounted. The wording is misleading, though the result is harmless. Fix: return false when `samePage` regardless of hash.
- **Draft detection is otherwise tight:**
  - Opening Edit without changing anything does not prompt (test "does not ask when nothing was changed…").
  - Cancel and a successful Save clear the draft.
  - Whitespace-only evidence or new-skill names are ignored (`evText.trim() !== ""`, `name.trim() !== ""`).
  - Removing a skill clears its draft through the effect cleanup.
  - A changed status on the new-skill form with an empty name is not counted. That is acceptable.

## E - Evidence

- **Tests exist and mostly bite.**
  - Mutation M5 (resume pre-select restored) fails 8 tests.
  - M4 (failed-save prompt removed) fails the named test.
  - The E2E mutation evidence `evidence/p3/tdd/final-skill-edit-drafts/05-e2e-mutation.txt` shows the Playwright test failing with `Expected: 1 Received: 0` when `navigate: null`.
- **E1 (medium): the unit tests do not prove the guard beats the Next.js router.**
  - Mutation M1 (bubble phase instead of capture) passes all 27 profile tests. The comment at `useLeaveGuard.ts:53-55` says capture phase is the point ("Capture phase on the document runs before Next.js's link handler").
  - The reason: in jsdom Link has no router (`if (!router) { return; }`), so the "also guards links outside the page" test uses a hand-built `<a>` and only checks `fireEvent.click`'s return value.
  - Only the E2E test (`e2e/profile.spec.ts`, "asks before main navigation discards an unsaved skill edit") would catch M1. I did not run it.
  - Fix: add a unit test that registers a later capture or React handler which records `event.defaultPrevented`, or state in the PR that the E2E is the only guard for this property.
- **E2 (low): mutation M2 survives.** No test edits only the status, so dropping `editStatus !== skill.status` (`SkillItem.tsx:47`) passes. Fix: add a test that changes only Status in the edit form, then follows a link and expects `false`.
- **E3 (low): mutation M3 survives.** No test checks that a save still in flight does not prompt, the stated design at `page.tsx:51`. Fix: add a test with a deferred PUT that follows a link while it is pending and expects `true` (or decide the behaviour per L3).
- **TDD order is present:**
  - Resume: `dcb6325` RED → `5f2e3b8` GREEN → `7b680f9` refactor (Prettier).
  - Profile: `fde4523` RED → `dec2304` GREEN, then `0864df4` RED → `9fbdbca` GREEN.
  - The RED logs fail for the intended reason. Resume `01-red.txt`: `Tests 8 failed | 5 passed (13)`. Profile `01-red.txt`: `Tests 5 failed | 20 passed (25)`. `03-red-other-drafts.txt`: `Tests 2 failed | 25 passed (27)`.
  - Two of the original 10 profile tests passed in RED ("lets the user leave after confirming", "does not ask when nothing was changed…"). They are negative cases, so that is expected.
  - The E2E test (`3786e8f`) came after GREEN, with a mutation run instead of a RED.
  - `dec2304` also touched `StatusSelect.tsx` unintentionally; `f45078b` reverted it. That is transparent.
- **The evidence README is candid** about E2E flakiness: "28 passed, 3 failed", then "30 passed, 1 failed: `job-gap-analysis.spec.ts:11` … Not counted as a pass". So the claimed state is "full E2E not green locally". I did not re-run E2E, coverage, lint, typecheck or build. Those numbers are the author's claims.

## A - Architecture

- No new dependencies (no `package.json` change in the diff).
- `useLeaveGuard` is a small, self-contained client hook. Moving `beforeunload` out of `useProfile` and exposing `unsaved` keeps the data hook free of page policy.
- The draft registry (`drafts` Set plus a `useCallback` `setDraft` that returns the same Set when nothing changed) avoids render loops. Under StrictMode the effect's cleanup-then-set is idempotent.
- **A1 (low): the hook's location and selectors.** The hook lives in `src/app/profile/` but is generic. If Experience or Interview pages need it, it should move to a shared location. Not needed now. `isPlainInternalClick` ignores SVG `<a>` (`if (!(anchor instanceof HTMLAnchorElement)) return false;`, `useLeaveGuard.ts:20`); none exist today.

## R - Risk

- **SA1–SA3, SA7:** unchanged. No server, route or validation code changed.
- **SA4:** strengthened. AI proposals now need an explicit tick, and acceptance still needs the Add click. The planted-quote risk remains: a user can tick a planted Demonstrated claim, and it passes the verbatim check. So this is a mitigation, not a fix, and the docs must say so (C1).
- **SA6:** secret scan of the 28 changed files was clean (quoted above). I saw no personal data in the diffed fixtures; the tests use "TypeScript", "Docker" and similar.
- **SA8:** no new packages.
- **Data loss:** see L1–L3. Not a security issue, but residual user-data-loss paths.
- **Performance:** one document click listener while a draft exists. Negligible.

## UI-state checklist

| Action | Situation | Result and test |
| --- | --- | --- |
| Follow an internal link with a draft | Double activation | A double-click can show two `confirm` dialogs if the first is OK'd before the route transition unmounts the page. Harmless. No test. |
| Save | 401, 404, 500 | Any non-OK PUT sets `error` and keeps `unsaved` true, so `saveFailed` prompts on navigation. Test: "asks before internal navigation when a submitted edit failed to save" (M4 caught). 401 text is `SESSION_EXPIRED`; no separate 401 navigation test. |
| Save | Stale data or removed item | Removing a skill with a draft clears its entry via the effect cleanup. No dedicated test. No cross-tab staleness handling (last write wins, D4). |
| Save | Retry after failure | The Retry button is unchanged. A successful retry clears `unsaved` and `error`, so the prompt goes away. No navigation-after-retry test. |
| Navigation prompt | Keyboard focus and announcement | `window.confirm` is native and modal, and Enter on a link fires `click` with `button: 0`, so keyboard users are guarded. The resume page adds a non-live hint paragraph ("Nothing is selected for you…"). Fine. |
| Browser history | Back/Forward | Not guarded (L1). No test. |
| Programmatic navigation | `router.push`/`replace` | Not guarded (Sign out, L2). No test. |
| Mount | StrictMode effects | Idempotent. Not tested explicitly. |
| Leave site | Reload or tab close | `beforeunload` while `unsaved || hasDraft`. Test: "warns on reload or tab close while the edit is unsubmitted". |
| Follow a link | Modifier or new tab | Not intercepted. Test: "does not intercept links opened in a new tab or with a modifier key". |

## Key test probes (summary)

1. "selects no proposal automatically…": catches a return to `selected: !s.alreadyInProfile` (M5, verified).
2. "asks before internal navigation when a submitted edit failed to save": catches `saveFailed = false` (M4, verified).
3. "also guards links outside the page…": does **not** catch the bubble-phase mutation M1 (verified). Only the E2E test would.

## Verdict

**Approve with changes.** Both behaviours are implemented correctly and tested, the TDD trail is real, and the targeted tests, Prettier and the secret scan pass on the head extraction. Before merge:
- fix C1 (the security docs contradict the code and AC1 asks for the documentation);
- record or fix L1 (Back/Forward) in the PR;
- consider E1, so the unit tests prove the capture-phase property.

## Findings

| # | Heading | file:line | Severity | Finding | Suggested fix |
| --- | --- | --- | --- | --- | --- |
| C1 | Context | docs/security.md:66; docs/security-review.md:85; docs/openai-demo-provider.md:28 | medium | At 07a227c the docs still say proposals are "**pre-selected** (`selected: !s.alreadyInProfile`)" and "opt-out, not opt-in". AC1's "document as mitigation, not complete solution" is not met in the committed range. | Update both security docs: opt-in is a partial mitigation, the planted-quote item stays open or gets a partners' decision. Add a dated note to the historical QA line. |
| L1 | Logic | src/app/profile/useLeaveGuard.ts:34 | medium | "The browser's Back and Forward buttons are not covered." The draft is lost silently on Back. | Record it as a known limit in the PR and docs, or add a popstate or history-sentinel guard. |
| L2 | Logic | src/app/SignOutButton.tsx:19 | low | `router.replace("/login");` from a button bypasses the anchor-only guard, so drafts and failed saves are discarded on Sign out. | Consult the guard before signing out, or document it as intended. |
| L3 | Logic | src/app/profile/page.tsx:51-53 | low | An in-flight save that later fails after client navigation is never shown to the user. | Document it, or guard while the save queue is pending. |
| L4 | Logic | src/app/profile/useLeaveGuard.ts:26-28 | low | A same-page link without a hash (the nav "Profile" link on `/profile`) prompts "Leave this page and discard it?" though nothing is lost. | Treat any `samePage` URL as not leaving. |
| L5 | Logic | src/app/resume-import/page.tsx:105 | low | Edits to an unticked proposal are silently ignored at Add. | Optional: show a ticked-count next to Add. |
| E1 | Evidence | src/app/profile/useLeaveGuard.ts:56; src/app/profile/page.test.tsx ("also guards links outside the page") | medium | Mutation capture `true` to `false` passes all 27 unit tests. Only the E2E test checks the Next-router ordering. | Add a unit assertion that a later listener sees `defaultPrevented`, or state the E2E dependency. |
| E2 | Evidence | src/app/profile/SkillItem.tsx:47 | low | Dropping `editStatus !== skill.status` passes all tests. | Add a status-only edit test. |
| E3 | Evidence | src/app/profile/page.tsx:53 | low | `saveFailed = unsaved` (prompt during in-flight save) passes all tests. The stated design is untested. | Add a deferred-PUT navigation test. |
| A1 | Architecture | src/app/profile/useLeaveGuard.ts:20 | low | Generic hook lives under `profile/`; SVG anchors are ignored. | Move it to a shared location when a second page needs it. No action now. |

## Not verified

- Playwright E2E (including the new `e2e/profile.spec.ts` test and the updated `e2e/resume-import.spec.ts`), full `npm test` and coverage, lint, typecheck and build. I did not run them; the numbers in `evidence/p3/final-revise/` are the author's.
- Behaviour against a real Supabase project, the real OpenAI provider, Vercel production, or remote CI and CodeQL.
- Partner B's original live reproduction on PR #34 (GitHub, not accessible).
- The uncommitted working-tree edits to `docs/security.md`, `docs/security-review.md`, `docs/openai-demo-provider.md` and `evidence/p3/final-qa/README.md` that appeared during this review.

---

_Redaction note (2026-12-15): the local Windows account name in one scratch path was replaced with `<user>`. No other text was changed._
