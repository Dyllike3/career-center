# Factual retrospective evidence summary — 2026-12-14

This is a retrospective **source pack**, not a completed sprint meeting, standup, personal reflection or account of either person's feelings. Dates identify artifacts, not invented working sessions. Partners must supply genuine interpretations and confirm sprint boundaries themselves.

| Recorded event | Evidence | Observable lesson / limit |
| --- | --- | --- |
| Auth/profile RED→GREEN→REFACTOR | `69bb0ef` → `1b88bdb` → `ce43ad7`; `evidence/p3/tdd/issue-2-auth-profile/` | Tests preceded implementation; later review fixed failed-save retention, URL checks and JSON content type. Live RLS remains unrun. |
| Resume proposals cycle | `1fb251f` → `b8416ae` → `687335c`; `evidence/p3/tdd/issue-3-resume-import/` | Human confirmation and grounded quote validation are testable; a planted verbatim sentence remains an acknowledged injection limit. |
| Interview cycle/revision | `d3b8075` → `ed565d5` → `1fa582a`, fix `b52c8b0`; `reviews/T6-ai-review.md` | Independent review found duplicate-accept/pending-answer consistency gaps. Claim-before-save and tests added; two-write crash window remains. |
| Experience/project revisions | `30ee12d` → `b9ce718` → tests-only `a18a259`, fix `bdce511` | Stale links retained on edit; linking does not mutate profile evidence. Soft cap is not a concurrency-proof DB cap. |
| Release callback | `dacae98` → `6a0b403`, review fix `3bb545a`, E2E fix `0bd1612` | No refactor claimed; SiteURL and redirect-cookie behavior need live verification. |
| B takeover during Gap Analysis | RED `3e0977d`; original recovery patch and `evidence/p3/tdd/issue-12-gap-analysis/` | Claude's uncommitted work was preserved; Codex independently validated and completed it. Not a new Claude skill run. |
| B publication | Issues #8–#15, draft PRs #16–#23; `evidence/p3/publication/` | Actual GitHub numbers differ from local task IDs; preserve stack mapping and genuine TDD history. |
| A/B reconciliation | Merge `7caa918`, parents `e9d1d92` and `04ab7e2`; `docs/ab-integration-report.md` | Ten conflicts resolved; canonical project service connected to Portfolio; both histories retained. |
| Combined E2E failures then success | `evidence/p3/ab-integration/05-*`, `06-*`, `18-*`, timing investigation | Initial runs failed 9/21 and 7/21. Acknowledgement/navigation waits preceded unchanged assertions; later 22/22 passed. No proof all flakiness is gone. |
| Remote security recovery | PR #22 CI run `49234319637`, attempt 1 failure then attempt 2 success | Failure was HTTP 403 capability/access, not a reported vulnerable package. Keep failure evidence; do not weaken gates. Owner configuration change not observed. |
| Integrated CI | PR #24 CI `49256894337`, CodeQL `49256894328` | Required checks passed on `7caa918`; AI review skipped; build is not a deployed release. |
| Actual human review | Seven current-head COMMENTED/APPROVED records in `evidence/p3/submission-readiness/` | B manually reviewed/approved A PRs #1–#7. A's B reviews remain pending; no reciprocal approval inferred. |

## Evidence-backed improvement proposals (not historical decisions)

1. Make release status consistently separate local, remote and live backend evidence; link SHA-specific CI and approval records.
2. Run migrations/RLS/RPC/concurrency checks in a disposable project before production and preserve sanitized output.
3. Keep response synchronization and stale-proposal tests; monitor actual E2E failures rather than adding retries reflexively.
4. Resolve provider budget/rate-limit/security and course scope before promising live extraction.
5. Complete reciprocal reviews and author disclosures; publish paired blog/video only after both verify the content.

## Human completion prompts

- What did each partner actually learn? Write in your own words and cite artifacts you personally used.
- Which sprint dates/meetings/planning decisions actually occurred? Link genuine notes rather than inventing them.
- Where are the required standups (three per sprint per partner, 12 total)? Empty templates do not count. Missing historical updates must be disclosed, not backdated.
- What trade-offs did you personally accept during source review? Do not copy an AI verdict as your own.
- Each partner writes their separate 500-word reflection; this summary is neither reflection and supplies no signature or contribution percentage.

The older `docs/retrospective.md` describes the homework skill/MCP assignment. It is preserved and must not be misrepresented as two completed P3 sprint retrospectives.
