# p3/20-qa-fixes — evidence index and publishing steps

The branch fixes the bugs from the live QA of the staging deployment
(`evidence/p3/deploy/qa/README.md`). It is based on `p3/ab-integration` at
`7caa918`, the head of PR #24, and is **local only: not pushed, no PR opened**.

| What | Where |
| --- | --- |
| QA report (sanitized) and fix status | `evidence/p3/deploy/qa/README.md` |
| TDD evidence | `evidence/p3/tdd/issue-20-*/`, `evidence/p3/tdd/issue-19-login-redirect/` |
| Final validation (lint, typecheck, tests, coverage, E2E, build, format) | `validation/` (code commit in `validation/commit.txt`) |
| Independent AI reviews and resolutions | `evidence/p3/reviews/issue-20-clear-review.md`, `issue-20-security-review.md`, `issue-20-resolutions.md` |
| PR description | `docs/prs/pr-20-qa-fixes.md` |
| Drafts for PRs #1–#7 and comments for #16–#24 | `evidence/p3/publication/qa-github-drafts.md` |

## Publishing (the user runs these; Claude Code's guard hook blocks `git push`)

1. Push the branch:

   ```
   git -C E:\career-center-wt\qa-fixes push -u origin p3/20-qa-fixes
   ```

2. Open a **draft** pull request on GitHub:
   - **base:** `p3/ab-integration`
   - **compare:** `p3/20-qa-fixes`
   - **title:** "Fix live-QA findings: evidence links, per-account target role, signup errors, confirmations, a11y"
   - **body:** the contents of `docs/prs/pr-20-qa-fixes.md`
   - URL: https://github.com/Dyllike3/career-center/compare/p3/ab-integration...p3/20-qa-fixes

3. In `evidence/p3/publication/qa-github-drafts.md`, replace `<QA report link>`
   and `<fix PR link>` with the real URLs. Then paste each section into its PR on
   GitHub (edit the description of #1–#7; add a conversation comment on
   #16–#24). Do not submit an approval.

4. Read each page back and run the checklist at the end of the drafts file.

The branch includes the T9 commits (`p3/19-login-redirect`), so pushing it also
publishes them. `p3/19-login-redirect` itself does not need a separate push.
