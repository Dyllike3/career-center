# Issue #20 (p3/20-qa-fixes) — resolutions of the independent AI reviews

Reviews: `issue-20-clear-review.md` (R1–R8) and `issue-20-security-review.md`
(S1–S6), both run in separate sub-agent contexts against `47563ba`. Both
verdicts: approve with changes, no blocking finding. Resolutions by the writing
session (REVISE step). Human review by Partner B is still required.

| Finding | Resolution | Where |
| --- | --- | --- |
| R4 = S1 (should-fix) signup body revealed registered accounts | **Fixed, test-first.** Every unconfirmed signup now answers `{ user: null, needsConfirmation: true }`; the test compares the full bodies of a new and an existing address. Remaining limitation recorded: with Supabase "Confirm email" off, a new signup gets a session, so the two cases stay distinguishable. Keep "Confirm email" on in production | `e7bb47c` RED, `b2bf4c7` GREEN; `evidence/p3/tdd/issue-20-auth1-signup-errors/04-*`, `05-*` |
| R3 (should-fix) browser missed the 200-skill / 50-evidence limits | **Fixed, test-first.** `skillCountError` / `evidenceCountError` in `profileRules.ts`, used by `addSkill`, `addEvidence` and `validateProfileInput` (same messages). Follow-up: resume import now checks the limit before applying, so it still answers 400 rather than 500 | `1cc1bd3` RED, `69938b8` GREEN, `21732a1`; `evidence/p3/tdd/issue-20-evidence-link-validation/04-*`, `05-*` |
| R1 Partner B files changed; formatting reflow | Reflow of `addRequirement` reverted. Partner B named as required human reviewer for `src/app/gap-analysis/page.tsx`, `src/lib/gapAnalysis.ts`, `src/app/useStoredString.ts` in the PR description | `21732a1` |
| R2 uncommitted QA README | Committed with the evidence update | this commit |
| R5 race / extra work per save | Extra project read skipped when nothing was renamed (`hasSkillRenames`, unit-tested). The two-tab race is accepted under D4 (last write wins) and recorded in the PR | `21732a1` |
| R6 PRIV-1 side effects | Documented, not changed: the legacy shared role is discarded (cannot be attributed to a user); per-account roles remain in browser storage after sign-out, not shown to other accounts | PR description, QA README |
| R7 `aria-invalid` dropped while error shown | Fixed: the failing field is recorded at submit time | `21732a1` |
| R8 E2E legacy-key assertion could not fail | Fixed: the spec seeds the legacy key before the second account signs in | `21732a1` |
| S2 rate-limit signal | Accepted and documented (Supabase rate limits; low value) | this file |
| S3 roles readable in storage after sign-out | Deferred (same as R6). Clearing on sign-out would need a change to the sign-out flow; the recommended follow-up is server-side storage of the target role (Partner B's production Gap Analysis) | PR description |
| S4 save + link update not atomic | Accepted; failure is logged and the stale link stays visible and editable. A single RPC is a possible later change | PR description |
| S5 deployment hostname / team slug in evidence | Kept on purpose: the user asked that the tested deployment be identified; it is behind Vercel SSO and carries no credentials | QA README |
| S6 local Windows username in logs | Fixed: replaced with `[REDACTED_USER]` in `evidence/p3/qa-fixes/validation/` and `evidence/p3/tdd/issue-19-login-redirect/03-validation.txt` | this commit |

Also disclosed: `1cc1bd3` ran Prettier on `src/lib/profile.test.ts`, which
reflowed some existing lines in that test file (whitespace only).

Validation after the resolutions: `evidence/p3/qa-fixes/validation/` (commit in
`commit.txt`).
