# Sprint 1 — retrospective (evidence-based draft)

Provisional plan dates Dec 12–13; both partners must confirm the actual sprint boundaries and add their own observations. This is prepared after development from recorded artifacts, not a claimed historical meeting.

## What went well
- Auth/profile and Resume Import preserve real RED/GREEN/REFACTOR histories. Shared contracts, modular CLAUDE.md, hook checks and feature-skill iteration establish the workflow.
- Partner B's Job Center and JD extraction branches and TDD evidence exist. See the [PR index](../../prs/README.md).

## What did not go well
- Production configuration initially blocked live verification, leaving memory/fake tests as the primary development path.
- Separate writer/reviewer contexts exposed validation and ownership edge cases; review revisions required further tests. Actual reviewer logs preserve the findings.
- At the original release, standup files were empty. Three artifact-based A progress notes were later added to each sprint; genuine past messages are still needed for contemporaneous evidence. No backdated entry is created.

## Proposed changes for Sprint 2 (confirm with both partners)
- Use a single integrated candidate and record actual SHA and deployment environment for each validation.
- Preserve failing output, separate AI and human decisions, and verify real SQL/auth separately from fake-provider CI.
- Gather collaboration records as work happens.

## Metrics
Historical sprint-end counts are not established for the provisional dates. Use SHA-specific evidence rather than inventing an end-of-sprint total. Partner A/B standup counts: unverified; no authentic entries in the repository at release. Both partners add personal retrospective observations and confirm the timeline.

## Partner A — retrospective observations (AI-assisted draft, added 2026-12-15 PT)

**Worked:** Establishing the contracts and ownership split before separate feature branches let the other partner build the job-side workflow on a common model. Test-first auth and resume-import histories made the independent reviews actionable. I directed the workflow and product decisions; Claude Code performed implementation, test execution and detailed code review. [PR #1](https://github.com/Dyllike3/career-center/pull/1), [#2](https://github.com/Dyllike3/career-center/pull/2), [#3](https://github.com/Dyllike3/career-center/pull/3).

**Needs improvement:** Green memory/fake tests were not proof of production signup, RLS or real AI behavior. The handoff initially left service configuration and integration for later; the individual review and async standup evidence was not recorded consistently as work happened. Early review fixes to validation and interview consistency show why explicit failure retention and independent review matter.

**Action proposed for the next sprint:** Bring live environment checks forward, retain the failing output and exact commit for each test run, use one integrated candidate with both feature histories, and record actual cross-partner decisions and short status updates in the repository as they occur. The three entries in [Sprint 1 standups](standups.md) are dated today and reconstructed from artifacts, not a replacement for missing contemporaneous messages.

Partner A should confirm this draft matches their personal observations; Partner B should add their own observations and both partners confirm actual sprint boundaries. No joint retrospective meeting is claimed.
