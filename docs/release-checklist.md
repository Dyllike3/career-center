# Release checklist (Partner A)

These are the steps only the user can do: they publish, they merge, or they
need credentials. Claude Code prepared everything up to this point. Its guard
hook blocks `git push`, so you run these yourself. State as of 2026-12-13.

## 1. Push the local branches

From any checkout of the repository:

```
git push origin p3/4-adaptive-interview
git push -u origin p3/6-experiences-projects
git push -u origin p3/8-release-readiness
```

As of 2026-12-13, by `git branch -vv` (local tracking refs, not a fresh fetch):
- `p3/1`, `p3/2`, `p3/3` and `p3/7` matched their GitHub branches.
- `p3/4` was ahead.
- `p3/6` and `p3/8` were not on GitHub.

Check again before pushing with `git fetch && git status -sb` on each branch.
Push the others too if they show "ahead".

## 2. Open the stacked PRs (GitHub web UI; no `gh` CLI on this machine)

Each PR's base is the branch below it, so each diff shows only its own work.
Paste the description from `docs/prs/`, then fill in the AI % and what you
reviewed.

| PR | Compare URL | Description |
| --- | --- | --- |
| 1 | https://github.com/Dyllike3/career-center/compare/main...p3/1-planning-contracts | `docs/prs/pr-1-planning-contracts.md` |
| 2 | https://github.com/Dyllike3/career-center/compare/p3/1-planning-contracts...p3/2-auth-profile-db | `docs/prs/pr-2-auth-profile-db.md` |
| 3 | https://github.com/Dyllike3/career-center/compare/p3/2-auth-profile-db...p3/3-resume-import | `docs/prs/pr-3-resume-import.md` |
| 4 | https://github.com/Dyllike3/career-center/compare/p3/3-resume-import...p3/7-partner-b-handoff | `docs/prs/pr-4-partner-b-handoff.md` |
| 5 | https://github.com/Dyllike3/career-center/compare/p3/7-partner-b-handoff...p3/4-adaptive-interview | `docs/prs/pr-5-adaptive-interview.md` |
| 6 | https://github.com/Dyllike3/career-center/compare/p3/4-adaptive-interview...p3/6-experiences-projects | `docs/prs/pr-6-experiences-projects.md` |
| 7 | https://github.com/Dyllike3/career-center/compare/p3/6-experiences-projects...p3/8-release-readiness | `docs/prs/pr-7-release-readiness.md` |

Merge bottom-up, with merge commits, after Partner B's human review. Never
squash: the RED/GREEN/REFACTOR commits are evidence.

## 3. Production

Follow `docs/production-setup.md` §6 (Supabase, Vercel, verification). Save
the results under `evidence/p3/deploy/`.

## 4. Still open for the user

- Fill in the AI % and your own review notes in each PR description.
- H1: Slack `#projects` approval evidence.
- Q1: roles vs feature areas (see `docs/p3-checklist.md`).
- The AI provider decision (`production-setup.md` §4).
- Standups, reflections, blog post and video: these are personal deliverables that Claude must not write for you.
