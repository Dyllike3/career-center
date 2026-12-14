> **Security correction (2026-12-14):** CodeQL analysis completed successfully, but the separate [CodeQL security check 151541399257](https://github.com/Dyllike3/career-center/runs/151541399257) failed with a high-severity `js/incomplete-sanitization` finding in `e2e/helpers.ts`. PR #24 is **not security-green**. The finding must be fixed and the separate security check rerun successfully; workflow success alone is insufficient. Historical success snapshots below describe workflow execution, not absence of security alerts.

# PR draft archive and actual publication (Partner A and B)

Historical descriptions were drafted with Claude Code and later OpenAI Codex; actual published PR bodies are authoritative. **Historical drafts; actual Partner B Issues and draft PRs are listed below.** Before opening, the author fills in the
"% AI-generated" estimate and what they personally reviewed. Claude cannot know
either.

Stacked PRs: each PR's base is the branch below it, so each diff shows only
its own work. Merge bottom-up with merge commits (never squash or force-push;
the TDD commits must survive).

| PR | Draft | Head → base |
| --- | --- | --- |
| 1 | [pr-1-planning-contracts.md](pr-1-planning-contracts.md) | `p3/1-planning-contracts` → `main` |
| 2 | [pr-2-auth-profile-db.md](pr-2-auth-profile-db.md) | `p3/2-auth-profile-db` → `p3/1-planning-contracts` |
| 3 | [pr-3-resume-import.md](pr-3-resume-import.md) | `p3/3-resume-import` → `p3/2-auth-profile-db` |
| 4 | [pr-4-partner-b-handoff.md](pr-4-partner-b-handoff.md) | `p3/7-partner-b-handoff` → `p3/3-resume-import` |
| B-11 | [pr-11-jd-extraction.md](pr-11-jd-extraction.md) | `p3/11-jd-extraction` → `p3/10-job-center` |
| B-1 | [pr-16-ci-cd.md](pr-16-ci-cd.md) | `p3/16-ci-cd` → `p3/7-partner-b-handoff` |
| B-10 | [pr-10-job-center.md](pr-10-job-center.md) | `p3/10-job-center` → `p3/7-partner-b-handoff` |
| B-12 | [pr-12-gap-analysis.md](pr-12-gap-analysis.md) | `p3/12-gap-analysis` → `p3/11-jd-extraction` |
| B-13 | [pr-13-portfolio.md](pr-13-portfolio.md) | `p3/13-portfolio` → `p3/12-gap-analysis` |
| B-14 | [pr-14-planner.md](pr-14-planner.md) | `p3/14-planner` → `p3/13-portfolio` |
| B-15 | [pr-15-applications.md](pr-15-applications.md) | `p3/15-applications` → `p3/14-planner` |
| 5 | [pr-5-adaptive-interview.md](pr-5-adaptive-interview.md) | `p3/4-adaptive-interview` → `p3/7-partner-b-handoff` |
| 6 | [pr-6-experiences-projects.md](pr-6-experiences-projects.md) | `p3/6-experiences-projects` → `p3/4-adaptive-interview` |
| 7 | [pr-7-release-readiness.md](pr-7-release-readiness.md) | `p3/8-release-readiness` → `p3/6-experiences-projects` |

`Closes #n` lines use **local** issue numbers (`docs/issue-plan.md`). Historical drafts may use local issue identifiers; use the actual Issue/PR mapping below for publication. Never interpret local planning numbers as GitHub closing references.

Review-skill branch `p3/17-review-pr` also bases on handoff; it is a sibling ofCI and#10. See [consolidated delivery](../partner-b-delivery-report.md) for the actual graph and integration draft. Local issue numbers must not be used as remote closing references.

Additional drafts: [#17 review skill](pr-17-review-pr.md), [combined delivery audit](pr-b-delivery-audit.md).

## Actual Partner B publication

| Local task | GitHub Issue | Draft PR | Head → base |
| --- | --- | --- | --- |
| 10 | [#8](https://github.com/Dyllike3/career-center/issues/8) | [#16](https://github.com/Dyllike3/career-center/pull/16) | `p3/10-job-center` → `p3/7-partner-b-handoff` |
| 11 | [#9](https://github.com/Dyllike3/career-center/issues/9) | [#17](https://github.com/Dyllike3/career-center/pull/17) | `p3/11-jd-extraction` → `p3/10-job-center` |
| 12 | [#10](https://github.com/Dyllike3/career-center/issues/10) | [#18](https://github.com/Dyllike3/career-center/pull/18) | `p3/12-gap-analysis` → `p3/11-jd-extraction` |
| 13 | [#11](https://github.com/Dyllike3/career-center/issues/11) | [#19](https://github.com/Dyllike3/career-center/pull/19) | `p3/13-portfolio` → `p3/12-gap-analysis` |
| 14 | [#12](https://github.com/Dyllike3/career-center/issues/12) | [#20](https://github.com/Dyllike3/career-center/pull/20) | `p3/14-planner` → `p3/13-portfolio` |
| 15 | [#13](https://github.com/Dyllike3/career-center/issues/13) | [#21](https://github.com/Dyllike3/career-center/pull/21) | `p3/15-applications` → `p3/14-planner` |
| 16 | [#14](https://github.com/Dyllike3/career-center/issues/14) | [#22](https://github.com/Dyllike3/career-center/pull/22) | `p3/16-ci-cd` → `p3/7-partner-b-handoff` |
| 17 | [#15](https://github.com/Dyllike3/career-center/issues/15) | [#23](https://github.com/Dyllike3/career-center/pull/23) | `p3/17-review-pr` → `p3/7-partner-b-handoff` |

AI percentages remain pending author confirmation; Partner A review of B PRs is pending. B human comments and approvals on A PRs are verified in the current snapshot. Local planning task numbers are not GitHub issue numbers.

## Current integration and human reviews — 2026-12-14

[Draft integration PR #24](https://github.com/Dyllike3/career-center/pull/24): `p3/ab-integration` → `p3/8-release-readiness`, tested head `7caa918`. CI/CodeQL passed; AI review skipped. B manually commented and approved A PRs #1–#7 at current heads. A review of #16–#24 is pending. [Verified evidence](../../evidence/p3/submission-readiness/README.md). Historical draft percentages are not author-confirmed estimates.
