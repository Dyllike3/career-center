> **Security correction (2026-12-14):** CodeQL analysis completed successfully, but the separate [CodeQL security check 151541399257](https://github.com/Dyllike3/career-center/runs/151541399257) failed with a high-severity `js/incomplete-sanitization` finding in `e2e/helpers.ts`. PR #24 is **not security-green**. The finding must be fixed and the separate security check rerun successfully; workflow success alone is insufficient. Historical success snapshots below describe workflow execution, not absence of security alerts.

# CI/CD and security gates — current verified status

Owner B; human reviewer A. Updated 2026-12-14 Pacific. [Exact runs, jobs and attempts](../evidence/p3/submission-readiness/README.md).

| Workflow/job | Behavior | Actual remote result |
| --- | --- | --- |
| CI quality | Changed-code Prettier, zero-warning ESLint, TypeScript | Passed #22/#24 |
| CI test | Unit/integration/component/script tests, ≥70% lines/statements/branches/functions | Passed #22/#24 |
| CI E2E | Playwright memory backend/fake LLM | Passed #22/#24; not live Supabase |
| CI build | Production compilation/build | Passed #22/#24; not deployment |
| CI audit | npm audit high/critical gate, production and dev packages | Passed #22/#24 |
| CI Dependency Review | Dependency diff high-severity gate | Passed #22 attempt 2 and #24 attempt 1 |
| CI secrets | Repository scanner plus full-history pinned Gitleaks | Passed #22/#24 |
| CI required checks | Fail-closed summary of required jobs | Passed #22/#24 |
| CodeQL Analyze (javascript-typescript) | Advanced security-extended analysis workflow | Passed #22/#24; inspect Security alerts separately |
| CodeQL security check (separate) | Reports newly introduced security alerts | Failed high severity on #24; locally fixed, remote rerun pending |
| AI PR Review | Disabled unless approved repository variable/provider setup | Skipped, not passed; rubric execution still open |
| deploy-check smoke | Successful external deployment → home 200 and signed-out /api/me 401 | No live deployment/smoke evidence |
| Dependabot | Weekly dependency/action update configuration | Configuration exists; no execution inferred from CI |

PR #22 head `70c986e8b989a382f1e784974aadf1e7f4b0f953`: [CI attempt 2](https://github.com/Dyllike3/career-center/actions/runs/49234319637), [CodeQL](https://github.com/Dyllike3/career-center/actions/runs/49234319666).
PR #24 head `7caa91851f64ceeda48b951a4345bd965f2cbec9`: [CI attempt 1](https://github.com/Dyllike3/career-center/actions/runs/49256894337), [CodeQL](https://github.com/Dyllike3/career-center/actions/runs/49256894328).

## Preserved failure and successful recovery

#22 attempt 1 failed Dependency Review on the pinned action's HTTP 403 access/capability path. Its required summary correctly failed. Attempt 2 passed without a code/history rewrite; #24 also passed. The old failed logs remain in publication evidence; this update does not replace them. No administrator setting change was observed by Codex, so do not claim an exact owner-side toggle or paid upgrade. No CI gate was disabled, bypassed or weakened by this documentation update.

## Implementation decisions retained

- PR trigger has no base-branch filter for stacked PRs; push-to-main is also configured. Workflow must be present in the relevant head; passing integrated CI does not imply every isolated sibling PR ran CI.
- Third-party Actions use pinned commit SHAs. Token default is contents-read, with narrowly scoped job exceptions such as CodeQL security-events write.
- Prettier checks changed code/config, not a whole-repository reformat. Markdown/evidence are excluded by the CI script. Negative formatter/lint/typecheck/coverage/E2E checks are genuine **local** evidence in `evidence/p3/ci/`; no remote fault injection is invented.
- `.githooks/pre-commit` invokes the staged repository scanner. Enable per clone with `git config core.hooksPath .githooks`; never bypass hooks. Gitleaks is checksum-pinned in CI.
- Coverage gate is 70% on all four metrics. Local integration measured 647 tests, 94.47% lines and 22 parallel E2E; remote job success is independently recorded without inventing exact remote counts.
- AI review remains off; no key, dependency, paid service or percentage is added by this update. Separate AI code review evidence is not an execution of the skipped Actions workflow.
- Vercel uses an owner-configured Git connection. `deploy-check.yml` **does not deploy or enforce promotion**. A successful CI build is not proof that Vercel waits for CI; the owner must configure/verify the intended release process.

## Owner verification (not performed here)

Require a PR, genuine cross-partner review, stale/latest-push review handling, conversation resolution and up-to-date checks on main. Required contexts must include the relevant `CI required checks`, analysis and separate `CodeQL` security check; a successful `Analyze (javascript-typescript)` does not imply the separate security check passed. Owner verification is pending; no setting change is made. Preserve merge commits/TDD history; do not force push, squash or require linear history. Apply equivalent discipline to stacked bases. Classic branch protection could not be read by the integration account; no setting is inferred from a green run.

Keep Dependency Graph, available secret scanning/push protection and Dependabot alerts/security updates enabled as appropriate for this public repository. Retain advanced CodeQL rather than accidentally replacing it with default setup. No repository setting is changed here.

## Reproduce locally

```bash
npm run typecheck
npm run lint -- --max-warnings 0
npm run test:coverage
npm run test:e2e
npm run build
npm audit --audit-level=high
node scripts/scan-secrets.mjs --tracked
node .claude/hooks/test-hooks.mjs
```

Deployment: follow [all seven migrations/eight RLS scripts and integration-preview runbook](production-setup.md). Smoke command after an actual deployment:

```bash
DEPLOY_URL=https://YOUR-VERIFIED-DEPLOYMENT.vercel.app node scripts/deploy-smoke.mjs
```

Independent AI review/resolutions: `evidence/p3/reviews/pr-16-clear-review.md`, `pr-16-resolutions.md`. Partner A human review of #16–#24 is pending; B's approvals of A #1–#7 do not satisfy it. New documentation changes after `7caa918` require their own review/checks; no automatic CI result is assigned to unpushed files.
