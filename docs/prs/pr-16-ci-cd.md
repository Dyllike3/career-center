# PR draft: CI/CD pipeline and security gates (#16, Partner B)

**Head → base:** `p3/16-ci-cd` → `p3/7-partner-b-handoff` (stacked PR; do not squash or force-push).
**Status:** not pushed, not opened. Nothing in this PR has run on GitHub Actions.

## Summary

Adds the GitHub Actions pipeline and security gates required by rubric section 4: Prettier
(changed files), ESLint with zero warnings, typecheck, Vitest with a 70 % coverage gate,
Playwright E2E, production build, `npm audit`, dependency review, secrets scanning
(repository scanner plus gitleaks), CodeQL, a disabled-by-default AI PR review, a deployment
smoke check, and weekly Dependabot updates. Local pre-commit secrets scanning is included.
Full description: `docs/ci-cd.md`.

Local issue #16 (no GitHub Issue exists yet). Commits: `ab6c3fd`, `ad410b3`, `19673c4`.

## Acceptance criteria

Proof column: **local** means run on a developer machine, logs in `evidence/p3/ci/`.
**pending** means it can only be proven by a GitHub Actions run after this PR is pushed.

- [x] Prettier, lint (zero warnings), and typecheck commands pass on the branch (local)
- [ ] `quality` job green on GitHub (pending)
- [x] Coverage gate: `npm run test:coverage` fails below 70 % (local negative test) and passes at 87.24 % lines
- [ ] `test` job green on GitHub (pending)
- [x] E2E: 9/9 pass locally; a deliberately failing spec fails the command (local)
- [ ] `e2e` job green and uploads traces on failure (pending)
- [x] `npm run build` passes locally
- [ ] `build` job green (pending)
- [x] `npm audit --audit-level=high`: 0 vulnerabilities locally
- [ ] `audit` and `dependency-review` jobs green (pending)
- [x] Secret scanner blocks staged fake secrets and `.env.local` and never prints the value (local)
- [ ] gitleaks passes over the full history (pending; the binary was never executed)
- [ ] CodeQL produces results in the Security tab (pending)
- [x] AI review is skipped unless `AI_REVIEW_ENABLED` is `true` (by workflow condition; never run)
- [ ] `required` summary job fails when any job fails (pending)
- [ ] `deploy-check` passes against a real preview (blocked on #5)

## Test evidence (actual local results, 2026-12-13)

- typecheck: pass. lint `--max-warnings 0`: pass.
- `npm run test:coverage`: 21 files, 254 tests pass; lines 87.24 %, statements 86.64 %, branches 81.44 %, functions 90.17 %.
- `npm run test:e2e`: 9 passed (11.3 s). `npm run build`: pass. Hook self-test: 20/20.
- Negative gates: `evidence/p3/ci/03-negative-gates.txt`, `04-negative-secrets.txt`, `05-post-commit-checks.txt`.
- Pinned action SHAs and gitleaks checksum compared with GitHub: `06-action-pins.txt` (all match).
- After review fixes: `07-after-review-fixes.txt`.

This is not a TDD feature; no RED/GREEN/REFACTOR hashes.

## Security checklist (docs/security.md)

No data access or user-owned tables are added, so SA1–SA5 do not apply.
- [x] SA6 No secrets: tracked-file scan clean; no secret values anywhere; AI review key would be a repository secret entered in the GitHub UI only.
- [x] SA7 Safe output: the scanner prints file, line, and rule only (tested).
- [ ] SA8 Dependencies: one approved devDependency (`prettier`); `npm audit` clean locally; CI audit pending.
- Residual risks: regex scanner has false negatives (gitleaks is the second layer and has not run); dev-dependency advisories can redden unrelated PRs; `ai-review.yml` has never run and its diff visibility without a shell is unknown.

## Independent AI review (C.L.E.A.R., separate context)

Verbatim: `evidence/p3/reviews/pr-16-clear-review.md`. Verdict: approve with changes, 16 findings.
Resolutions: `evidence/p3/reviews/pr-16-resolutions.md` — **12 fixed, 3 accepted, 1 deferred**
(deploy-check host filter, until #5 gives the production URL).

Follow-ups from a later blind `/review-pr` V1 test run (not a replacement for the review above):
`evidence/p3/reviews/pr-16-followups-from-review-pr-v1.md`. Rubric items 7 and 8 (Vercel preview/production deploy)
are **deferred to #5**, not implemented here.

## Limitations and unverified items

- No workflow, CodeQL, dependency review, Dependabot, or AI review has run on GitHub.
- gitleaks was not executed locally (sandbox declined running the downloaded binary).
- `npm audit` failing on a vulnerable package was not demonstrated.
- Branch protection / required checks are repository settings, not changed.
- Shared config touched with Partner A's consent per D8: `vitest.config.mts`, `eslint.config.mjs`. Partner A please review these two files.

## AI disclosure

- **% AI-generated (estimate):** __ % (author to fill in; Claude cannot know)
- **AI tools:** Claude Code (Sonnet 5.5), one general-purpose reviewer sub-agent (separate context). No custom skill or MCP server was used for this PR.
- **Human review by the author:** (author to fill in what they actually read and ran)
- **Security check:** scanner output never contains matched values; no secrets in diff; paid AI review disabled.

## Writer/Reviewer workflow

- [x] WRITE: Claude Code session (Partner B directing)
- [x] REVIEW: independent AI review, saved in `evidence/p3/reviews/`
- [x] REVISE: resolution table above
- [ ] HUMAN REVIEW: Partner A (required; not done)

## Human review (Partner A)

(To be written by Partner A with the C.L.E.A.R. headings. Not filled in by AI.)
