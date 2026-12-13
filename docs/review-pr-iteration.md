# /review-pr iteration log

Skill versions are kept under `docs/review-pr-versions/vN/`. V1 is preserved unchanged.
Everything below comes from real runs; nothing here is a prediction.

## V1 test run 1 (target: issue #16 at `ab6c3fd`, pre-fix)

How it was run: the skill cannot be invoked by Claude (`disable-model-invocation: true`), so I
launched the `pr-reviewer` and `security-reviewer` definitions as two separate sub-agents with only
the repo path, the range `p3/7-partner-b-handoff...ab6c3fd` and the spec location. They were told
not to read `evidence/p3/reviews/`. Outputs saved verbatim:
`evidence/p3/reviews/review-pr-v1-test1-pr-reviewer.md` (19 findings, approve with changes) and
`review-pr-v1-test1-security-reviewer.md` (10 findings, approve with changes).
This tests the agent definitions and the two-context idea. It is **not** evidence of a human
invoking `/review-pr`; that run is listed below as still to do.

Ground truth: the 16 findings of the earlier independent review of the same diff
(`evidence/p3/reviews/pr-16-clear-review.md` on `p3/16-ci-cd`). Matching was done by me by hand.

| Known finding (resolution row) | pr-reviewer | security-reviewer |
| --- | --- | --- |
| 1 AI review Bash/`id-token` exfiltration | yes (R1) | yes (3) |
| 2 No tests for CLI scripts | yes (E4) | no |
| 3 Action pins/checksum unverifiable | yes (E3) | yes (4) |
| 4 Scanner misses lowercase/JSON/URL credentials | partly (L4, lowercase only) | partly (8) |
| 5 gitleaks fixture allowlist | no | yes (9) |
| 6 `--tracked` crashes on deleted files | yes (R4) | no |
| 7 Missing base commit crashes format check | yes (L3) | no |
| 8 Dev-advisory noise from `npm audit` | yes (R3) | no |
| 9 `cancel-in-progress` on `main` | yes (L6) | yes (2) |
| 10 `skipped` counted as success | yes (L5) | yes (9) |
| 11 `SECRET = process.env.X` false positive | **no** | **no** |
| 12 `format` script rewrites A's files | yes (A3) | no |
| 13 `docs/ci-cd.md` not Prettier-clean | **no** | **no** |
| 14 `deploy-check` accepts any https URL | no | yes (5, 6) |
| 15 Negative-test header wording | partly (E2) | no |
| 16 Hook needs manual activation | yes (A2) | yes (7) |

Recall of the pair combined: 14 of 16 known findings (counting 4 and 15 as partial). Each reviewer
alone: pr-reviewer 11, security-reviewer 8. Together they cover more than either alone, so keeping two
contexts earned its cost. Precision was not measured by counting; see the verification below.

New findings not in the earlier review, which I checked against the repository:

| Finding | Check | Result |
| --- | --- | --- |
| New `prettier` dependency approval not recorded | `grep -i approv docs/ci-cd.md` | confirmed: approval was given in chat, not recorded in the repo |
| Required-check name `CodeQL` is wrong, job is `Analyze (javascript-typescript)` | `codeql.yml`, `docs/ci-cd.md` line 88 | confirmed, still wrong on `p3/16-ci-cd` |
| README references missing `05-…` evidence file | `git show ab6c3fd:evidence/p3/ci/README.md` | confirmed at `ab6c3fd`; file exists in later commits |
| `playwright-report/` uploaded but never produced | `ci.yml:94`, `playwright.config.ts` reporter `list` | confirmed |
| `.mts` not format-checked | `format-check-changed.mjs:26` | confirmed |
| Rubric items 7/8 have no Actions deploy stage | workflows | confirmed; relies on Vercel integration (#5) |
| deploy-smoke has no fetch timeout | not re-checked | unchecked |
| `.envrc` / `settings.local.json` not in forbidden list | not re-checked | unchecked |

So at least 6 of the reviewers' new findings were real; the unchecked ones are not counted.

### Observations that drove V2

1. **Both reviewers missed 11 and 13.** Those two only appear when something is run (the scanner on
   a `process.env` line; Prettier on a doc). V1 told the agents to read. V2 tells them to extract the
   head commit into a scratch directory and run read-only checks. (pr-reviewer did this once
   spontaneously for the scanner, which shows it is feasible.)
2. **The same finding came back from both reviewers with different severities** (cancel-in-progress
   low vs low, `skipped` low, hook low, SHAs medium vs low). V1 phase 4 did not say how to merge. V2:
   merge duplicates, keep the higher severity, show both.
3. **V1 verified only findings rated high.** There were none, yet five medium findings needed
   checking and all five of the ones I checked by hand were real. V2 verifies medium and high, and any
   "file/check/reference is missing" claim, and records the command used.
4. **"Approval not recorded" was reported as a gap in a blind run.** The approval existed in the
   conversation only. V2 asks the consolidator to say whether a decision is in the repo or only in
   conversation, so the author is told to record it rather than accused of skipping it.
5. **Neither report separated what could not be checked offline.** The security report did; the PR
   report buried it in findings. V2 requires a "Not verified" list from both agents and a separate list
   in the summary.
6. **No check that a reviewer returned the required structure.** V2 adds a structure check before
   consolidation.

Not changed: read-only constraints, no posting to GitHub, saving verbatim, two separate contexts.

## V2

Files: `.claude/skills/review-pr/SKILL.md` (now V2), `docs/review-pr-versions/v2/SKILL.md` (snapshot),
agent definitions updated (run-what-you-can and not-verified rules). V1 snapshot is untouched.

## V2 test run 2 (target: issue #10 at `bfa93b7`, pre-fix)

Same method as run 1 (two sub-agents given the agent definitions plus V2 rules, blind to later commits and to
the earlier #10 review). Outputs saved verbatim: `evidence/p3/reviews/review-pr-v2-test2-pr-reviewer.md`
(12 findings) and `review-pr-v2-test2-security-reviewer.md` (7 findings); both approve with changes.

**V2 rule "run what you can" worked.** pr-reviewer ran typecheck, lint, the full Vitest suite (23 files, 272 tests)
and coverage on the new files; security-reviewer ran the five targeted test files (50 tests). Both listed what they
did not run (E2E, build, scanner, real Supabase). In run 1 neither had run anything.

Ground truth: the 20 findings in `evidence/p3/reviews/issue-10-clear-review.md` on `p3/10-job-center`
(resolution table `issue-10-resolutions.md`).

| Known finding | Found? |
| --- | --- |
| 1 Cap is read-then-insert; list loads every row | yes, both (pr 3, sec 1) |
| 5 `rls_jobs.sql` gaps (ownership transfer) | yes (sec 4) |
| 8 UTF-16 vs SQL length, `trim` vs `btrim` | yes (pr 12, sec SA3 note) |
| 14 Stale shared docs | yes (pr 1) |
| 19 `params` awaited before `withUser` | yes (pr 2) |
| 11 Missing tests (boundaries/odd input) | partly (pr 10: boundaries only) |
| 18 Edits to A's `proxy.ts`/`AppHeader.tsx` | partly (pr C: noted, judged minimal) |
| 20 DELETE has no content-type check | partly (sec SA3 note, reasoned CORS) |
| 2 Double click on Confirm delete | no |
| 3 Editing a job deleted elsewhere | no |
| 4 Supabase test could not tell which query an `eq` belonged to | no (pr called the mock tests adequate) |
| 6 "RLS restricts" stated as fact | no |
| 7 "verbatim" overstated | no |
| 9 Upper-case UUID differs between backends | no |
| 10 Escaped description can exceed 64 KiB | no (sec called the 64 KiB cap fine) |
| 12 413/415 tested only on POST | no |
| 13 No page tests for failed delete/401/edit-while-gone | no |
| 15 Focus lost after save; no announcement | no |
| 16 `aria-label` on `li`; merged field errors | no |
| 17 Failed load disables the form for good | no |

Recall: 5 clear + 3 partial of 20 (25 % to 40 %), much lower than run 1 (14 of 16). The misses are almost all
**interaction states in the UI** (double submit, stale edit, failed load, focus, announcements) and **test-quality
details** (which assertion distinguishes which query; routes tested on only one verb). Both reviewers read the page
and tests for correctness of the happy path and the stated criteria, but did not walk error, empty, and race states.

Checks on the reviewers' new findings (done by me with `git show bfa93b7:<file>`):

| New finding | Result |
| --- | --- |
| pr 4: `maxLength` on title/company truncates silently | confirmed (`page.tsx:80,90`) |
| pr 7: `list` ordered by `created_at` only | confirmed (`supabase.ts:69`) |
| pr 1: `architecture.md` still says "planned"; `api-contracts.md` lacks 409 | confirmed |
| pr 11: header comment of `supabase.ts` is cut mid-sentence | **not reproduced**: the comment is complete at `bfa93b7`. A false positive from reading a diff hunk. |
| sec 2 / pr 5: last-write-wins PATCH | plausible, matches D4 (accepted design) |

So the one clear false positive came from a cosmetic claim made without quoting the line. Run 1's new findings
that I checked were all real.

### Observations that drove V3

1. **No UI-state walk.** Both missed interaction states. V3 adds a checklist to pr-reviewer for any diff that adds a
   page or component: for each action, what happens on double activation, server 404/401/500, stale data, retry,
   keyboard focus and screen-reader announcement; and "is each of these covered by a test that would fail?".
2. **Weak test-quality probing.** V3 asks pr-reviewer to name, for the two or three most important tests, a one-line
   mutation that the test would or would not catch (this is how the #10 author found a test that could not fail).
3. **One false positive from an unquoted claim.** V3 requires each finding to quote the exact line it relies on,
   and the consolidator to reopen any finding that says text is "cut", "missing" or "mismatched".
4. **Severity again inconsistent** (the cap race was medium in pr, low-to-medium in sec). Run-1 rule (keep the
   higher, show both) is unchanged.

## V3

Files: `.claude/skills/review-pr/SKILL.md` (now V3), `docs/review-pr-versions/v3/SKILL.md` (snapshot), `pr-reviewer.md`
(UI-state and mutation prompts, quote-the-line rule), `security-reviewer.md` (quote-the-line rule). V1 and V2
snapshots are untouched. V3 has **not** been run yet; it is a proposal derived from the two runs above.

## Still to do (not claimed)

- Run V3 on a third diff (for example #11, once built) and compare recall again; only then say whether V3 helped.
- A human types `/review-pr p3/7-partner-b-handoff...p3/10-job-center` in a fresh Claude Code session
  so the skill itself is exercised; save that transcript's review and note what differs from the
  sub-agent simulation.
- Check whether custom agents in `.claude/agents/` register in a fresh session.
