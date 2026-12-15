# Sprint 2 — retrospective (evidence-based draft)

Provisional plan dates Dec 14–15; this draft records facts observed through the Dec 14 technical release, not a claimed completed sprint meeting. Confirm the final sprint boundary and actual discussions with both partners.

## What went well
- A/B integration retained both histories; the combined candidate passed 737 tests, 30 E2E and 94.98% lines.
- Actual staging QA recorded 53 passed checks and 13 distinct bugs. Test-first QA fixes and two independent reviews produced reproducible regression evidence.
- Eight SQL RLS groups passed on Supabase. A privilege correction is versioned. [Release PR #26](https://github.com/Dyllike3/career-center/pull/26) merged and the main-triggered production deployment became READY.

## What did not go well
- Email confirmation initially redirected to localhost. The integrated production signup/public access and signed-in flows still need live verification.
- Format, fake-fixture scanner and CodeQL findings required corrections. Historical failures are preserved. A local job-gap timing issue and Windows symlink limitations remain documented.
- AI provider and CI AI-review execution remain unavailable/skipped. Remaining personal review sign-offs were deferred while releasing; standup evidence is incomplete.

## Proposed next improvements (confirm with both partners)
- Establish a real two-user staging/production test matrix and complete email configuration before final demo recording.
- Complete review and evidence while branches are active; use explicit release gates and honest AI attribution.
- Capture real asynchronous coordination at the time, not reconstructed invented meetings.

## Metrics at the observed technical release (not final sprint-end totals)
737 tests; 30 E2E; 94.98% lines; eight live RLS groups; 20 production HTTP checks; PR #26 merged. Nine A-directed AI-assisted COMMENT reviews on B PRs #16–#24; B approvals on A #1–#7; B #25 and remaining personal confirmations outstanding. Actual issue closures and authentic standup counts at sprint end are not established. Both partners add their own observations.
