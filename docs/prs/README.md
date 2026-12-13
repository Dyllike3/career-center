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
| 5 | [pr-5-adaptive-interview.md](pr-5-adaptive-interview.md) | `p3/4-adaptive-interview` → `p3/7-partner-b-handoff` |
| 6 | [pr-6-experiences-projects.md](pr-6-experiences-projects.md) | `p3/6-experiences-projects` → `p3/4-adaptive-interview` |
| 7 | [pr-7-release-readiness.md](pr-7-release-readiness.md) | `p3/8-release-readiness` → `p3/6-experiences-projects` |

`Closes #n` lines use **local** issue numbers (`docs/issue-plan.md`). No GitHub
Issues exist yet. Replace them with real GitHub numbers once issues are created,
or write "Local issue #n" instead.
