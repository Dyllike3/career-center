# Sprint 2 — Planning (provisional)

**Dates:** Mon 2026-12-14 → Tue 2026-12-15 (Dec 15 = feature freeze, validation, docs, recording, submission)
**Status:** provisional; finalize in the Sprint 1 retrospective with Partner B.

## Sprint goal

Complete the workflow (Interview → Recommendations → Plan → Tracking), release
to production, and produce the deliverables.

## Candidate items

| Issue | Owner | Item | Priority |
| --- | --- | --- | --- |
| #4 | A | Adaptive Interview (T6, TDD, worktree) | P0 |
| #6 | A | Experiences & Projects UI | P1 |
| #12 | B | Gap Analysis (if not finished) | P0 |
| #13 | B | Portfolio recommendations | P1 |
| #14 | B | Career Planner | P1 |
| #15 | B | Application Tracker | P1 |
| — | both | Integration, security review, coverage ≥ 70 %, production release | P0 |
| — | both | README, blog post, demo video, reflections, showcase | P0 |

## Feature freeze

Tue 2026-12-15, 12:00 PT (proposed). After freeze: bug fixes, docs, video only.

## Cut rule

If time runs short, P1 items are cut **only with both partners' agreement and
the user's sign-off**, and recorded in `p3-checklist.md` as not delivered.

## Partner A — scope reconciliation (added 2026-12-15 PT)

This addendum records the observed execution of A's originally planned scope. The original provisional plan and proposed freeze remain unchanged; no historical meeting, actual freeze time, or joint agreement is inferred.

| A work item | Recorded result |
| --- | --- |
| Adaptive Interview and Experiences/Projects | [PR #6](https://github.com/Dyllike3/career-center/pull/6) and [PR #7](https://github.com/Dyllike3/career-center/pull/7) published Dec 13 PT; integrated in Sprint 2. |
| Staging QA and regression fixes | Manual auth observations and automated Playwright MCP findings documented in [PR #25](https://github.com/Dyllike3/career-center/pull/25); CI follow-up preserved. |
| Production integration | [PR #26](https://github.com/Dyllike3/career-center/pull/26) merged; both histories retained, eight real RLS fixture groups passed, technical release verified. Remaining personal sign-offs were deferred, not waived. |
| Live extraction and final candidate | [PR #32](https://github.com/Dyllike3/career-center/pull/32) merged; [PR #34](https://github.com/Dyllike3/career-center/pull/34) records real fictional-input extraction, reviewer workflow, parallel worktrees and follow-up fixes. #34 is open at the time of this addendum; #35 is tracked and B has opened #36. |
| Documentation and demo | Drafts and recording plan exist. Publication, actual recording, individual confirmation and course submission are separate tasks, not claimed complete here. |

**A's remaining work:** verify the final integration, review the open PRs, resolve or accurately disclose live signup and residual security limits, and finish submission materials. B's dates, planning decisions and feedback require B's own confirmation.
