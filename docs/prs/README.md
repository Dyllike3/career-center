# Local PR drafts (Partner A and B)

PR descriptions drafted by Claude Code, ready to paste when opening the PRs on
GitHub. **Not opened yet.** Before opening, the author fills in the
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
| 5 | (after `/implement-feature T6`) | `p3/4-adaptive-interview` → `p3/7-partner-b-handoff` |

`Closes #n` lines use **local** issue numbers (`docs/issue-plan.md`). No GitHub
Issues exist yet. Replace them with real GitHub numbers once issues are created,
or write "Local issue #n" instead.

Review-skill branch `p3/17-review-pr` also bases on handoff; it is a sibling ofCI and#10. See [consolidated delivery](../partner-b-delivery-report.md) for the actual graph and integration draft. Local issue numbers must not be used as remote closing references.

Additional drafts: [#17 review skill](pr-17-review-pr.md), [combined delivery audit](pr-b-delivery-audit.md).
