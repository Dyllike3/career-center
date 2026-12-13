<!-- /review-pr V1 test run 1 of 2, security-reviewer output. Target: local issue #16 at commit ab6c3fd
(range p3/7-partner-b-handoff...ab6c3fd). Blind run: the reviewer was told not to read
evidence/p3/reviews/ or any later commit. Saved verbatim (harness indentation removed). The harness flagged
this output as matching an instruction-shaped pattern ("settings-json"); nothing in it was executed.
AI review, not a human review. -->

AI security review (not a human review) of local issue #16 (CI/CD and security gates), branch p3/16-ci-cd at commit ab6c3fd, by security-reviewer

Scope: I read the diff `p3/7-partner-b-handoff...ab6c3fd` through `git show ab6c3fd:<path>`. I also read `docs/ci-cd.md` and `docs/security.md` at that commit, and rubric section 4 with gates S4.1 to S4.5. I ran no workflow, no scanner and no network calls.

**Not verified:**
- Nothing has run on GitHub Actions.
- gitleaks was never executed. The docs admit this.
- I could not check that the pinned action commit SHAs match the tags in the comments (checkout, setup-node and upload-artifact "v7", dependency-review "v3", codeql-action "v4", claude-code-action "v1"). I also could not check the gitleaks SHA-256, because I had no network.
- Supabase RLS is not touched by this change.

## SA1 Identity from session only: NOT APPLICABLE
The change adds no request handlers. `deploy-smoke.mjs` only calls `/api/me` unauthenticated and expects 401.

## SA2 Isolation: NOT APPLICABLE
There are no new tables or data access.

## SA3 Input validated: PASS (for the scripts)
- `deploy-smoke.mjs:8-19` requires an https URL and rejects embedded credentials. It does not restrict the host (finding 6).
- `format-check-changed.mjs:12-15` uses `execFileSync` with an argument array and `-z`, so there is no shell injection through file names.
- `ci.yml:43` and `ci.yml:174` pass event data through `env:`, not through `${{ }}` inside `run:` text.
- The only `${{ }}` in the AI prompt is `pull_request.number`, which is numeric (`ai-review.yml:46`).

## SA4 AI output validated and confirmed: NOT APPLICABLE
The AI review workflow only posts a comment. It cannot write to the profile.

## SA5 Untrusted documents: PASS with a caveat
`ai-review.yml:47` says the diff, title and body are untrusted data. The workflow is disabled by default (`ai-review.yml:27`) and uses `pull_request`, not `pull_request_target`. It skips fork PRs and Dependabot (`ai-review.yml:28-29`). No prompt-injection test exists, and none is expected for CI. See finding 3.

## SA6 No secrets: PASS, with caveats
- `ci.yml` and `deploy-check.yml` use no secrets. `ai-review.yml` references only `ANTHROPIC_API_KEY` and `GITHUB_TOKEN`, from the secrets store.
- The test file builds its fake secrets at runtime (`secret-patterns.test.mjs:5-19`), so it does not trip the scanners.
- `scan-secrets.mjs:36` and `secret-patterns.mjs:41-55` report only file, line and rule, and a test checks that the secret is not echoed.
- gitleaks runs with `--redact` (`ci.yml:163`).
- Caveats are findings 7 and 8 (weak or missing guards in the scanner).

## SA7 Safe errors: PASS
`deploy-smoke` prints only fixed strings and status codes. `scan-secrets` never prints matched text.

## SA8 Dependencies: FAIL (documentation gap)
- A new devDependency, `prettier ^3.10.2`, was added with a lockfile entry (version, registry URL, integrity hash).
- `CLAUDE.md` and `conventions.md` require the user's approval to be recorded in the PR. I found no record of approval in `docs/ci-cd.md`, `p3-checklist.md` or the diff.
- `npm audit --audit-level=high` is in CI (`ci.yml:124`). The 0-vulnerabilities result is local evidence only.
- The three new third-party actions (dependency-review, claude-code-action, codeql) are SHA-pinned and have Dependabot coverage (`dependabot.yml`).

## Other findings

**Workflow hardening (positive).**
- Top-level `permissions: contents: read` on every workflow.
- `persist-credentials: false` on every checkout.
- `timeout-minutes` on every job.
- No `pull_request_target`.
- gitleaks is downloaded with a pinned version and a checksum check (`ci.yml:153-161`).
- The required-check aggregator is built correctly: `if: always()`, and it treats `failure` and `cancelled` as bad (`ci.yml:166-183`).

**S4 gates.**
- S4.1 is partially met. The local scanner is built and was exercised (`evidence/p3/ci/04`). The pre-commit hook is opt-in (finding 7). The gitleaks CI layer is written but never run.
- S4.2 is met in code and unrun on GitHub.
- S4.3 CodeQL is written and unrun. The security-reviewer sub-agent is issue #17.
- S4.4 and S4.5 are met by `security.md` and `conventions.md`.
- The docs label the status honestly ("not run on GitHub").

## Findings table

| # | SA / topic | file:line | Severity | Finding | Suggested fix |
|---|---|---|---|---|---|
| 1 | SA8 | `package.json` (`prettier` devDependency); `docs/ci-cd.md` | Medium | A new dependency was added with no recorded user approval, which the project rules require. | Record the approval in `docs/ci-cd.md` and the PR before merge. If it has not been given, get it first. |
| 2 | CI integrity | `ci.yml:15-17` | Low | `cancel-in-progress: true` is keyed on `github.ref`. Two quick pushes to `main` cancel the earlier commit's CI, so that commit never gets a full run, including the secrets scan. | Use `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`. |
| 3 | AI review hardening | `ai-review.yml:32-35, 56-58` | Medium (latent, workflow disabled) | The job asks for `id-token: write`, which is probably not needed when `github_token` is passed. The allowlist uses prefix matches such as `Bash(gh pr comment:*)` and `Bash(git diff:*)`. Together with `Read` and `Grep` on the runner, an injected diff could steer the model to read runner files, such as `$HOME`, `GITHUB_*`, `.git/config` or anything holding the API key, and post them in the PR comment. `git diff --output=<file>` can write files. Same-repo PRs are not fully trusted content. | Drop `id-token: write` unless the action needs it. Remove the `Bash(git diff:*)` and `Bash(git log:*)` prefixes if `gh pr diff` is enough. Restrict `gh pr comment` to a fixed form. Add a comment forbidding any path outside the workspace. Have a human check this before setting `AI_REVIEW_ENABLED`. |
| 4 | Supply chain | `ci.yml:31` and others; `ci.yml:21-23` | Low (unverified) | I could not confirm that the action SHAs correspond to the tags in the comments, or that the gitleaks checksum is the published one. | Verify each SHA against its tag once, and the gitleaks checksum against the release's checksums file, before the first push. |
| 5 | Workflow trigger | `deploy-check.yml:6-30` | Low | A `deployment_status` run checks out the deployed commit, which can be a PR branch, and runs its `scripts/deploy-smoke.mjs` with `contents: read` and no secrets. Impact is limited by the missing secrets. | Optionally check out the default branch explicitly (`ref: ${{ github.event.repository.default_branch }}`), or restrict by `deployment_status.environment`. |
| 6 | SSRF / DoS | `scripts/deploy-smoke.mjs:8-35` | Low | Any https host is accepted. `fetch` has no timeout, so a hanging host holds the job until the 5-minute limit. | Allowlist `*.vercel.app` or the project's domain. Use `AbortSignal.timeout(10000)`. |
| 7 | S4.1 enforcement | `.githooks/pre-commit`; `docs/ci-cd.md` D6 | Low | The hook only works if each clone runs `git config core.hooksPath .githooks`. There is no automatic install, and `--no-verify` bypasses it. The second layer, gitleaks, has not run, and its history scan only catches secrets after a push. | Add an npm `prepare` script that sets `core.hooksPath` (this is a script, not a dependency). Keep the documented limit in the docs. |
| 8 | Scanner gaps | `scripts/secret-patterns.mjs:35-39, 24` | Low | `isForbiddenFile` does not catch `.envrc` or `.claude/settings.local.json`. The generic assignment pattern needs 20 or more characters from a narrow class, so passwords containing symbols are missed. `secret-scan:allow` can silence any line, with no restriction on where it is used. | Add `.envrc` and `settings.local.json` to the forbidden list. Consider allowing the marker only in test and fixture paths. Keep the "known limits" note in the docs. |
| 9 | Gate exemptions | `.gitleaks.toml:6-11`; `ci.yml:179` | Low | gitleaks ignores everything under `src/lib/fixtures/`, and the repository scanner ignores only the lockfile. A real secret placed in fixtures would pass gitleaks and be caught only by the repository scanner. The `required` job also treats `skipped` as success, so a job skipped by mistake would pass. | Keep the fixtures allowlist narrow, for example by file name. Have `required` fail unless the expected set of jobs is `success`, with `dependency-review` the only job allowed to be skipped, and only on push. |
| 10 | Test evidence | `docs/ci-cd.md` Acceptance table | Info | Criteria 1 to 8 have GitHub proof marked "pending". The negative-gate evidence is local only. | None needed now. Do not call S4.1 to S4.3 complete until a real Actions run is linked. |

## Verdict: approve with changes

No high-severity issues. The workflows follow least privilege, SHA pinning, no `pull_request_target` and no interpolation of untrusted data into `run:` steps. Before merging, record the Prettier approval (finding 1) and verify the SHAs and checksum (finding 4). Fix finding 3 before anyone enables `AI_REVIEW_ENABLED`. Findings 2, 5, 6, 7, 8 and 9 are low-risk improvements. The CI code is unverified until it has run on GitHub.
