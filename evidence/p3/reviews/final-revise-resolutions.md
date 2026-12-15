AI review (not a human review)

# Final REVISE pass: review summary and resolutions

- **Reviewed range:** `db3bf85...07a227c` on `p3/21-final-delivery`.
- **What it changed:**
  - Resume Import proposals are now opt-in (they start unselected).
  - Unsaved Career Profile drafts are guarded on internal navigation, in response to Partner B's live finding on PR #34.
- **Reviewers:** the named agents `pr-reviewer` and `security-reviewer`, each in its own context, run in parallel from the writing session. Both outputs are saved verbatim; one scratch path is redacted, as noted in the file:
  - [final-revise-pr-reviewer.md](final-revise-pr-reviewer.md): **Approve with changes**
  - [final-revise-security-reviewer.md](final-revise-security-reviewer.md): **Approve with changes**
- **Caveats:**
  - This summary and the fixes come from the writing session.
  - Partner B's human review is still required.
  - Partner B's live reproduction is quoted from their PR #34 comment ("internal navigation discards an unsaved skill-edit draft"). It was not re-run here.

## Deduplicated findings and resolutions

| ID | Source | Heading | file:line (at `07a227c`) | Severity | Finding | Verification | Resolution |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R1 | pr C1 + sec O3 | C / R | `docs/security.md:66`, `docs/security-review.md:85`, `docs/openai-demo-provider.md:28` | medium (pr) / low (sec) | The committed security docs still said proposals were pre-selected. The opt-in change was not yet documented as a partial mitigation. | confirmed: those edits were uncommitted at `07a227c` | **Fixed** in `24a60cc`. Proposals start unselected; this reduces one-click acceptance but does not detect planted text; the residual risk stays open for both partners. The QA line has a dated note. |
| R2 | sec O1 | R | `src/app/resume-import/page.tsx:107-108` | medium | A planted Demonstrated row still shows its status and quote; one tick plus Add saves it. | confirmed (by design) | **Accepted for now; decision for both partners.** Recorded in `docs/security.md` as residual risk. Options for the partners: flag instruction-like quotes, or require a separate confirmation for Demonstrated rows. |
| R3 | pr L1 | L | `src/app/profile/useLeaveGuard.ts` (doc comment) | medium | The browser Back and Forward buttons discard a draft without a prompt. | confirmed: the code comment states it | **Deferred, documented.** The App Router handles popstate itself, and a history-sentinel guard would interfere with Next's navigation; that needs its own design and tests. Recorded in the hook comment, the QA findings row PR34-1 and the PR description. |
| R4 | pr E1 | E | `useLeaveGuard.ts` capture flag | medium | The unit tests did not prove the capture phase, so a bubble-phase listener would still pass them. | confirmed by the reviewer's mutation M1 | **Fixed** (`e722136`). New test: "cancels the click before handlers on the link itself run". Under the bubble mutation, 3 tests fail (`evidence/p3/tdd/final-skill-edit-drafts/08-review-tests-mutations.txt`). |
| R5 | pr L2 | L | `src/app/SignOutButton.tsx:19` | low | Sign out (`router.replace`) bypasses the anchor-only guard. | confirmed: the guard only handles `a[href]` clicks | **Deferred, documented.** Sign out is a deliberate action from the app shell and also ends the session; asking there would need a shared guard across the shell. Listed as a limitation. |
| R6 | pr L3 | L | `src/app/profile/page.tsx` (`saveFailed`) | low | A save still in flight that fails after client navigation is never shown. | confirmed by reasoning; the same gap existed before | **Accepted, documented.** Navigation is no longer blocked while a save is in flight (tested, R9). A reload or tab close still warns. |
| R7 | pr L4 | L | `useLeaveGuard.ts:26-28` | low | A link to the current page (for example "Profile" on `/profile`) prompted although nothing would be lost. | confirmed by a RED test | **Fixed** test-first: RED `732cd30`, GREEN `f00aaae`. |
| R8 | sec O4 | R | `useLeaveGuard.ts:22` | low | `new URL(...)` threw on an unparseable href. | confirmed: the RED test caught `TypeError: Invalid URL` | **Fixed** test-first in the same RED and GREEN commits. Such links are skipped, since the browser cannot follow them either. |
| R9 | pr E2, E3 | E | `SkillItem.tsx:47`; `page.tsx:53` | low | A status-only draft and the "no prompt while a save is in flight" design were untested. | confirmed by the reviewer's mutations M2 and M3 | **Fixed** (`e722136`). Two tests added; each fails under its mutation (`08-review-tests-mutations.txt`). |
| R10 | sec O5 | E | `src/app/resume-import/page.test.tsx` | low | No UI test used the injection fixture. | confirmed | **Fixed** (`e722136`). `INJECTION_RESUME` with a planted, quoted Demonstrated "Rust" arrives unticked, and Add saves nothing. Fails under the pre-selection mutation. |
| R11 | sec O2 | R | `src/app/api/resume-import/accept/route.ts:9` | low (info) | The accept endpoint cannot prove that an item was selected; selection is a client-side control. | confirmed (by design) | **Accepted.** The authenticated user authors the request, equivalent to adding the skill by hand. Recorded here. |
| R12 | pr L5 | L | `src/app/resume-import/page.tsx` | low | Edits to an unticked proposal are ignored at Add. | not re-checked (UX, low) | **Accepted.** The hint "Nothing is selected for you. Tick each skill you want to add…" is shown above the list. A ticked count is optional. |
| R13 | pr A1 | A | `useLeaveGuard.ts` | low | The generic hook lives under `profile/`. | n/a | **Accepted.** Move it when a second page needs it. |

The hashes for R7 and R8 are on the branch: `git log --oneline db3bf85..HEAD`.

## Needs Partner B's confirmation

- **Opt-in resume proposals.** This changes A's feature, but it also changes the risk record both partners own.
- **Reconciling with Partner B's unpublished local commit `0596595`.** Per their PR #34 comment, that commit "protects submitted/failed-save drafts". This pass also guards failed saves on the profile page, so the two changes may overlap or conflict in `src/app/profile/*`.
- **`useProfile()` now returns `unsaved`, and no longer installs `beforeunload` itself.** Gap Analysis (Partner B) uses this hook read-only, so its behaviour is unchanged. The change still touches a hook B's page consumes.
- **The residual prompt-injection risk decision (R2), and whether the limits R3, R5 and R6 are acceptable for the demo.**
