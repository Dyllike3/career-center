# Issue #20 (p3/20-qa-fixes) — independent AI C.L.E.A.R. review

AI review (not a human review). A separate sub-agent context (Claude Code,
general-purpose agent following `.claude/agents/pr-reviewer.md`, read-only) was
given the spec and `git diff 7caa918..HEAD -- src e2e` at `47563ba`. It did not
write the code. Its report, as returned (whitespace normalized):

---

**Checked:** the full `src/`+`e2e/` diff plus surrounding code (`src/lib/interview.ts`,
`careerHistoryService.ts`, `interviewService.ts`, `api/auth/login/route.ts`, `api/me/route.ts`,
`useStoredString.ts`, `profileInput.ts`, `docs/team-ownership.md`), RED/GREEN commit stats, and the
`evidence/p3/tdd/issue-20-*` / `issue-19-*` file lists.

**Ran (in the worktree):** `npx vitest run` on the 15 affected test files → 15 files, 257 tests passed;
`npm run typecheck` → no errors; `npx eslint src e2e` → no problems;
`git diff --stat 7caa918..HEAD -- package.json package-lock.json src/lib/contracts.ts supabase docs/api-contracts.md` → empty
(no new dependencies, no contract change, no migration).

## C — Context
- Layers respected: new pure modules in `src/lib/` (`profileRules.ts`, `renameSkillLinks`, `postLoginPath`,
  `proposalChangesNothing`, `describeProfileFieldErrors`); server-only mapping in `src/server/auth/signupErrors.ts`;
  routes still use `withUser`/`withErrors`/`readJson`/`ok`/`fail`. Signup failure code stays `"unauthorized"`, so
  the `ApiErrorCode` contract is unchanged.
- **R1 (nit):** `src/app/gap-analysis/page.tsx`, `src/lib/gapAnalysis.ts`, `src/app/useStoredString.ts` belong to
  Partner B's production Gap Analysis. Changes are limited to PRIV-1, A11Y-3 `<main>`, and one formatting-only
  reflow of `addRequirement` (`gapAnalysis.ts:76`). Name Partner B as required human reviewer; drop or disclose the reflow.
- **R2 (nit):** `evidence/p3/deploy/qa/README.md` modified but uncommitted.

## L — Logic
- **R3 (should-fix):** the client does not enforce `PROFILE_LIMITS.maxSkills` (200) or `maxEvidencePerSkill` (50)
  (`src/lib/profile.ts` `addSkill`/`addEvidence`); the server rejects both (`profileInput.ts:125,154`). Adding the
  51st evidence item is accepted on screen, the PUT returns 400, and every later save fails — the PROF-1 failure
  class. Fix: count rules in `profileRules.ts`, used on both sides, with unit tests.
- **R4 (should-fix):** signup response bodies differ: an already-registered address returns `user: null`, a new
  unconfirmed signup returns a user object with an id — an enumeration oracle at the API level. The test compared
  only status. Fix: return `{ user: null, needsConfirmation: true }` for every unconfirmed signup; compare bodies.
  Related limitation: with Supabase "Confirm email" off, new and existing addresses remain distinguishable (session
  vs. "check your email"); record the setting as a deployment requirement. Not verified live.
- **R5 (nit):** `before` is read outside the save's transaction (two-tab race can leave a link stale; D4 already
  accepts last-write-wins). Every autosave now does an extra load and project list. Fix (optional): skip the project
  list/update when nothing was renamed; note the race.
- PROF-3, PRIV-1, auth redirect (`postLoginPath`/`safeNextPath`, `redirect()` outside `try`, no loop on
  `/%6Cogin`), INT-1 (`proposalChangesNothing` reuses `nextStatus`) checked and correct. Domain rules hold.
- **R6 (nit):** PRIV-1 side effects to document: the legacy role of the one legitimate owner is discarded; per-account
  roles remain in localStorage after sign-out (not shown in the UI).
- **R7 (nit):** `SkillItem.tsx:37-38` recomputes `aria-invalid` from the live input while the error alert stays until
  the next submit. Store the failing field or clear the error on change.

## E — Evidence
- TDD order verified: every RED commit changes only tests/helpers/evidence and is followed by GREEN (PROF-1 also REFACTOR).
  Evidence files present; their contents were not checked against real runs.
- Mutation probes: per-user key, legacy-key removal, `followSkillRenames` call, `evidenceUrlError` — all caught by
  tests. The R4 body difference was **not** caught.
- **R8 (nit):** `e2e/target-role-isolation.spec.ts:28-30` asserts the legacy key is null but never seeds it, so it
  cannot fail. Seed it before Blake's visit.

## A — Architecture
- Single source of rules (`profileRules.ts`), `withUser`/`ok`/`fail` reused, `projectService` reused, no new
  dependencies, no server-only import into client code. `browserNavigation.ts` is a reasonable test seam.

## R — Risk
- SA1, SA2 (Alice/Bob route test for PROF-3), SA3 (see R3), SA6/SA7 (signup logs code only, provider text never
  returned, both tested) hold. No open redirect. User text rendered as React text (no XSS). Main risk: R4.

## Not verified
Playwright E2E; real Supabase signup codes with confirmation on/off; live Supabase project updates; evidence
file contents; visual layout at 375 px.

| # | Heading | file:line | Severity | Finding | Suggested fix |
| --- | --- | --- | --- | --- | --- |
| R1 | Context | `gap-analysis/page.tsx`, `gapAnalysis.ts:76` | nit | Partner B files changed; unrelated reflow | Name Partner B as reviewer; drop/disclose reflow |
| R2 | Context | `evidence/p3/deploy/qa/README.md` | nit | Uncommitted change | Commit or discard |
| R3 | Logic | `src/lib/profile.ts` | should-fix | Client misses count limits | Shared count rules + tests |
| R4 | Logic/Risk | `api/auth/login/route.ts` | should-fix | Signup body reveals registered accounts | `user: null` for every unconfirmed signup; compare bodies |
| R5 | Logic/Risk | `api/profile/route.ts` | nit | Race; extra load/list per save | Skip when nothing renamed; note race |
| R6 | Logic | `gap-analysis/page.tsx` | nit | Legacy role discarded; roles remain after sign-out | Document |
| R7 | Logic | `profile/SkillItem.tsx:37-38` | nit | `aria-invalid` drops while alert shows | Store failing field / clear on change |
| R8 | Evidence | `e2e/target-role-isolation.spec.ts:28-30` | nit | Assertion cannot fail | Seed legacy key |

**Verdict: approve with changes** — fix R4 and R3 before merging; the rest are nits.

Resolutions: see `issue-20-resolutions.md`.
