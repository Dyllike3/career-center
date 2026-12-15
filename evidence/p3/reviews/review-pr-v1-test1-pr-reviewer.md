<!-- /review-pr V1 test run 1 of 2, pr-reviewer output. Target: local issue #16 at commit ab6c3fd
(range p3/7-partner-b-handoff...ab6c3fd). Blind run: the reviewer was told not to read
evidence/p3/reviews/ or any later commit. Saved verbatim (harness indentation removed).
AI review, not a human review. -->

AI review (not a human review) of local issue #16 CI/CD, branch p3/16-ci-cd at ab6c3fd (diff p3/7-partner-b-handoff...ab6c3fd) by pr-reviewer

Scope read: rubric section 4, the Partner B CI/CD row in team-ownership.md, handoff section 6 task 1, and docs/ci-cd.md at ab6c3fd. I read every workflow, script, config and evidence file in the diff via `git show ab6c3fd:<path>`. I did not read evidence/p3/reviews/ or any commit after ab6c3fd.

I ran one check myself. I extracted the ab6c3fd tree into the scratchpad and ran `node scripts/scan-secrets.mjs --tracked`. It reported 205 files clean. I did not run npm, tests, Playwright, or any workflow. No network was available, so action SHAs, the gitleaks checksum, and GitHub behaviour are unverified by me.

## C - Context
Checked: layering, ownership, and scope.
- The change adds no `src/` code. It is infra, scripts, and docs, which fits Partner B's CI/CD row. Shared files (`vitest.config.mts`, `eslint.config.mjs`, `package.json`) are listed as D8 for Partner A to review.
- **C1 (medium)** `package.json:40`, `package-lock.json`: this adds a new devDependency, `prettier ^3.10.2`. CLAUDE.md and conventions.md require the user's approval for new dependencies, recorded in the PR. `docs/ci-cd.md` has no approval record. Its only "approval" text concerns the AI-review API key. Suggested fix: record the approval, or ask for it, in ci-cd.md and the PR.
- **C2 (low)** `docs/ci-cd.md` "Settings the owner must apply" (about line 88): it tells the owner to require a check named `CodeQL`. The check actually reported by `codeql.yml` is the job name, `Analyze (javascript-typescript)`. Requiring a non-existent name would block every merge. Suggested fix: use the real job name, or give the job a stable `name:`.
- **C3 (low)** `docs/ci-cd.md` pipeline table: the table lists the `deploy-check.yml` job as `smoke` and its check name as the long `Smoke test deployed URL`. That is fine, but the `required` job aggregates only seven jobs. CodeQL and deploy-check are not in it, so branch protection must list CodeQL separately. The doc says so, but see C2.

## L - Logic
Checked: each rubric section 4 item against the code.

| Rubric item | Where it lives | Status |
| --- | --- | --- |
| 1 ESLint and Prettier | `quality` job | done; Prettier covers changed files only (D1, a reasonable and documented tradeoff) |
| 2 Typecheck | `quality` job | done |
| 3 Unit and integration tests, 70% coverage gate | `test` job, `vitest.config.mts` thresholds | done |
| 4 Playwright E2E | `e2e` job | done; the `playwright.config.ts` webServer sets memory backend and fake LLM, with `reuseExistingServer: !CI` |
| 5 Dependency and security scanning | `audit`, `dependency-review`, gitleaks, CodeQL | done on paper; none of it has run |
| 6 AI PR review | `ai-review.yml` | written, off by default |
| 7 Vercel preview deployment | no workflow | not implemented; relies on the Vercel Git integration (D4) |
| 8 Production deployment on merge to `main` | no workflow | not implemented; same reliance (D4) |

- **L1 (medium)** Rubric items 7 and 8 are a "GitHub Actions pipeline with ... Vercel preview deployment" and "Production deployment on merge to main". The change satisfies them only through Vercel's external Git integration, which is blocked on #5. The docs are honest about this. Still, the grader may not count it as a pipeline stage, and `deploy-check.yml` has never run. Suggested fix: decide explicitly whether an Actions deploy job (`vercel deploy --prebuilt`) is needed for the rubric. Otherwise state in the PR that items 7 and 8 are deferred to #5.
- **L2 (low)** `scripts/format-check-changed.mjs:17`: the extension filter omits `.mts`, `.cts`, `.md`, `.toml`, and `.html`. `vitest.config.mts`, which this PR changes, is never format-checked. Suggested fix: add `mts|cts`, and consider md.
- **L3 (low)** `scripts/format-check-changed.mjs:12-16`: the `git diff` is not guarded. If `BASE_REF` is a SHA missing from the clone (for example a force-pushed `before` on push to `main`), `execFileSync` throws an uncaught stack trace. That does fail the job, but the message is unclear. Suggested fix: catch the error and fall back to `HEAD~1`, or print a clear message.
- **L4 (low)** `scripts/secret-patterns.mjs:24`: the assignment rule is uppercase only (`[A-Z_]*(?:SECRET|PASSWORD|TOKEN)`), so `password: "..."` and `apiKey = "..."` are missed. The doc admits the scanner is regex-based and gitleaks is the backstop, but gitleaks has never run (see E3).
- **L5 (low)** `ci.yml` `required` job: it treats `skipped` as a pass for every needed job, not only `dependency-review`, which is skipped on `push`. A job skipped through some future `if` would pass silently. Suggested fix: allow `skipped` only for `dependency-review`.
- **L6 (low)** `ci.yml:15-17`: `cancel-in-progress: true` also applies to pushes to `main`. A quick second push cancels the first run, and `required` then reports it as failed. Suggested fix: `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`.
- **L7 (low)** `deploy-smoke.mjs`: the `fetch` calls have no timeout (use `AbortSignal.timeout`). The `/` check also assumes the home page stays public. Today `proxy.ts` does not guard `/`, so that holds.

## E - Evidence
Checked: the evidence files, whether the tests would fail if the behaviour broke, and the claims in the docs.
- The local runs are consistent with the README. 242 tests pass, coverage is 87.24% lines, the build passes, and 9 E2E tests pass. The negative gates are real and well chosen, and 03 records a real finding: a lint warning exits 0, which led to `--max-warnings 0` (case 2b). The scanner and deploy-smoke unit tests would fail if the behaviour broke. They assert the rule, the line number, and that the secret never appears in the output, and they include false-positive cases and allow-marker scoping.
- **E1 (medium)** `evidence/p3/ci/README.md`: it says the post-commit format check is "re-run in `05-…`". At ab6c3fd only 01 to 04 exist, so the reference is dangling and criterion 2 in `docs/ci-cd.md` rests on a file that is not there. Suggested fix: add the file or remove the claim.
- **E2 (low)** `evidence/p3/ci/02-…txt` opens with a Prettier run that exits 2 ("No parser could be inferred" for `.gitleaks.toml`). The file records the failure without the fix. The README's "(.gitleaks.toml is not a Prettier file type)" and 03's rerun explain it, but a reader of 02 alone sees a red result.
- **E3 (medium)** Nothing from GitHub has run. The docs say so clearly. Items that are still unverified include the gitleaks binary and full-history scan (history or fixtures could trip it on first run), CodeQL, dependency-review, `ai-review`, and `deploy-check`. I could not check the pinned action SHAs (checkout, setup-node, upload-artifact, dependency-review, claude-code-action, codeql) or the gitleaks SHA-256 against upstream. A wrong SHA fails the workflow at the first run. The `ai-review` skipped-when-disabled behaviour (criterion 7) is proven "by workflow condition only".
- **E4 (low)** There is no test for `format-check-changed.mjs` or for `scan-secrets.mjs` argument handling (`--staged`, `--tracked`). Only the pure helpers are unit-tested. The `--staged` path is covered only by the manual evidence in 04.
- **E5 (low)** `playwright.config.ts` has no `retries` or `forbidOnly` for CI, and the reporter is `list` only. `ci.yml` uploads `playwright-report/`, which this config never produces. Only `test-results/` exists. Suggested fix: drop `playwright-report/` from the artifact, or add an html reporter on CI.

## A - Architecture
Checked: patterns, dependencies, and pinning.
- Third-party actions are pinned to commit SHAs with the tag in a comment. Dependabot covers github-actions and npm. Top-level permissions are `contents: read`, and `persist-credentials: false` is used throughout. Triggers are `pull_request` and `push` to `main`, with no `pull_request_target`.
- The scripts are dependency-free Node, in the style of the existing `.claude/hooks`. Decisions D1 to D8 are documented and match what is implemented.
- **A1** is the new `prettier` dependency (see C1).
- **A2 (low)** `.githooks/pre-commit` is opt-in per clone (`git config core.hooksPath .githooks`) and there is no `prepare` script. A partner who skips this gets no local gate. The doc states it, but this is a weak "pre-commit" control. Suggested fix: add an npm `prepare` that sets hooksPath, subject to approval.
- **A3 (low)** `package.json` adds `format` and `format:check`, which run Prettier over the whole repo. The doc warns that running `npm run format` rewrites Partner A's files. Consider omitting or renaming it until the `style:` commit.

## R - Risk
Checked: SA1 to SA8, secrets, untrusted input, and workflow security.
- SA6 and SA8: the scanner never prints matched values, and the test proves it. `.env*` is forbidden except `.env.example`, and my local run found nothing. `npm audit` is at the high threshold. SA8 also asks for approval of new packages (see C1). The `.gitleaks.toml` allowlist covers only the lockfile and `src/lib/fixtures/`.
- The ai-review design is sound for untrusted input. It runs on `pull_request` only, skips forks and Dependabot, uses a read-only tool allowlist, and passes the PR number rather than the PR body. It is off by default, and the paid key needs the owner's approval, which complies with the no-paid-services rule.
- **R1 (low)** `ai-review.yml:35`: `id-token: write` is granted although `github_token` is supplied. Least privilege would drop it if the action does not need OIDC. Verify against the action's documentation. The allowed `Bash(git diff:*)` prefix also permits flags such as `--output=<file>`, a minor write primitive. Suggested fix: restrict it to `git diff` without options, or drop it, since `gh pr diff` is already allowed.
- **R2 (low)** `deploy-check.yml`: it correctly passes the URL through `env`, not interpolated into the script, and `parseDeployUrl` enforces https and rejects embedded credentials. A deployment_status event can come from any integration, but the script only does GETs. SSRF is limited to the GitHub-provided URL. The Vercel Authentication caveat is documented.
- **R3 (low)** `audit` depends on the live advisory feed, so an unrelated new advisory can turn `main` red. This is acceptable for a gate, but consider an `--omit=dev` split or an allowlist process.
- **R4 (low)** `scan-secrets.mjs --tracked` uses `readFileSync` on every tracked path. A tracked symlink, a submodule, or a file deleted in the working tree would throw an uncaught error. This is not hit today.
- Dependabot PRs cannot read secrets, so `ci.yml`, which needs none, is fine.

## Verdict
**Approve with changes.** The pipeline is well designed, the local gates are verified, and the docs are unusually honest about what has not run on GitHub. Before the human review and merge:
1. Record the approval for `prettier`, or get it (C1).
2. Fix the dangling `05-…` evidence reference (E1).
3. Fix the CodeQL required-check name (C2).
4. State in the PR that rubric items 7 and 8 are deferred to #5 (L1).
5. Do not treat `ci.yml`, gitleaks, CodeQL, or the pinned action SHAs as working until a real Actions run is linked (E3).

## Findings table

| # | Heading | file:line | Severity | Finding | Suggested fix |
| --- | --- | --- | --- | --- | --- |
| 1 | C | package.json:40, package-lock.json | medium | New devDependency `prettier` with no recorded user approval | Record or obtain approval; note it in the PR |
| 2 | C | docs/ci-cd.md ("Settings the owner must apply") | low | Tells the owner to require a check named `CodeQL`; the real check name is `Analyze (javascript-typescript)` | Use the real name or set a stable job `name:` |
| 3 | L | .github/workflows (none) | medium | Rubric items 7 and 8 (Vercel preview and production deploy) have no workflow; they rely on Vercel's Git integration, blocked on #5 | Decide whether an Actions deploy job is needed, or state the deferral in the PR |
| 4 | L | scripts/format-check-changed.mjs:17 | low | The extension filter skips `.mts`, `.cts`, `.md`, `.toml`; `vitest.config.mts` is never checked | Add the extensions |
| 5 | L | scripts/format-check-changed.mjs:12-16 | low | The unguarded `git diff` throws on an unknown base SHA | Catch it and fall back or print a clear error |
| 6 | L | scripts/secret-patterns.mjs:24 | low | The assignment rule is uppercase only, so `password: "..."` is missed | Make it case-insensitive, or rely on gitleaks once it has run |
| 7 | L | ci.yml:166-183 | low | `required` accepts `skipped` for every job | Allow it only for `dependency-review` |
| 8 | L | ci.yml:15-17 | low | `cancel-in-progress` also cancels runs on `main` pushes, which `required` reports as failures | Enable it only for pull_request events |
| 9 | L | scripts/deploy-smoke.mjs:23-26 | low | No fetch timeout | Add `AbortSignal.timeout` |
| 10 | E | evidence/p3/ci/README.md | medium | References `05-…`, which does not exist at ab6c3fd | Add the file or remove the claim |
| 11 | E | evidence/p3/ci/02-…txt | low | Records a failing Prettier run (exit 2) without the fix in that file | Cross-reference 03 or re-run |
| 12 | E | docs/ci-cd.md; ci.yml, codeql.yml, ai-review.yml, deploy-check.yml | medium | No GitHub run of any workflow; action SHAs, the gitleaks checksum, and the gitleaks history scan are unverified by me | Push on a branch (with approval) and link real Actions runs in evidence/p3/ci/ |
| 13 | E | scripts/ (no tests) | low | `format-check-changed.mjs` and the `scan-secrets.mjs` CLI paths have no automated tests | Add a small integration test using a temp git repo |
| 14 | E | ci.yml:88-95, playwright.config.ts | low | `playwright-report/` is uploaded but never produced; there is no `retries` or `forbidOnly` | Drop the path or add an html reporter and CI settings |
| 15 | A | .githooks/pre-commit | low | The hook is opt-in with no `prepare` script | Auto-enable via `prepare` (needs approval) or keep the documented limit |
| 16 | A | package.json:15-16 | low | `format` and `format:check` cover the whole repo and would rewrite Partner A's files | Gate them or document them (already warned in ci-cd.md) |
| 17 | R | ai-review.yml:32-35, 56-58 | low | `id-token: write` may be unnecessary; `Bash(git diff:*)` allows `--output=` | Drop `id-token` if unused; restrict the git diff pattern |
| 18 | R | ci.yml:112-124 | low | `npm audit` can turn `main` red on unrelated new advisories | Define a triage or allowlist process |
| 19 | R | scripts/scan-secrets.mjs:23 | low | `readFileSync` on tracked symlinks, submodules, or deleted files throws | Skip with `lstat` or a try/catch |
