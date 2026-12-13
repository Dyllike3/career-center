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

## Still to do (not claimed)

- Run V2 on a second diff (the #10 Job Center branch) and compare against its known 20 findings.
- A human types `/review-pr p3/7-partner-b-handoff...p3/10-job-center` in a fresh Claude Code session
  so the skill itself is exercised; save that transcript's review and note what differs from the
  sub-agent simulation.
- Check whether custom agents in `.claude/agents/` register in a fresh session.
