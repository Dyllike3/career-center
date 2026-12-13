# PR drafts (Partner A)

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
| 5 | (after `/implement-feature T6`) | `p3/4-adaptive-interview` → `p3/7-partner-b-handoff` |

`Closes #n` lines use **local** issue numbers (`docs/issue-plan.md`). No GitHub
Issues exist yet. Replace them with real GitHub numbers once issues are created,
or write "Local issue #n" instead.
