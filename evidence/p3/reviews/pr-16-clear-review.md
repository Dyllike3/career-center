<!-- Independent AI review of branch p3/16-ci-cd (commit ab6c3fd), run by a general-purpose
sub-agent in a separate context that received only the diff location and the spec sources.
Saved verbatim (harness indentation removed; the only addition is a `secret-scan:allow` marker on two lines that quote the reviewer's fake probe strings, which are not secrets). This is NOT a human review; Partner A's
human review is still required. Resolutions are in pr-16-resolutions.md. -->

# Independent review: branch `p3/16-ci-cd` (commit ab6c3fd) vs `p3/7-partner-b-handoff`

Scope: 29 files, +1011/-13. I read the full diff, the four workflows, the scripts, the docs and the evidence README. I ran `npx vitest run scripts` (20/20 pass), `node scripts/scan-secrets.mjs --tracked` (205 files clean), `npx prettier --check` on the new files, and ad-hoc probes of the scanner regexes. I could not run GitHub Actions, gitleaks or anything networked. Nothing in the repo was modified.

## C - Context

- No Partner A feature code is touched (`src/` and `e2e/` have no diff). Shared config changes are limited to `vitest.config.mts` (script tests, 70 % threshold), `eslint.config.mjs` (`coverage/**` ignore) and `package.json`. These are disclosed as D8. **Low, accepted.**
- The only dependency change is `prettier ^3.10.2` (devDependency), with a matching lockfile entry. This matches the approval.
- No secrets, no `vercel.json` and no Vercel token. `deploy-check.yml` only reacts to `deployment_status`. This respects the Vercel Git integration rule.
- AI review is off by default: the job needs `vars.AI_REVIEW_ENABLED == 'true'`, and the repo variable is unset. `.env.example` has no CI variables. **OK.**
- `package.json`: a `format` script (`prettier --write .`) now exists. `docs/ci-cd.md` D1 says not to run it because it rewrites Partner A's files. **Low.** Fix: remove the script, or rename it to `format:all-DO-NOT-RUN-YET`, until the planned `style:` commit.
- `docs/ci-cd.md` is itself not Prettier-clean (`prettier --check` warns). Markdown is outside the changed-file extension list, so CI would not catch it. **Low.** Fix: run prettier on the doc, or state that Markdown is not checked.

## L - Logic

1. **`ai-review.yml:36-40,50` - exfiltration path via prompt injection. Medium.** The diff is untrusted, and the allowed tools include `Bash(gh pr comment:*)` and `Read`. An injected instruction could run `gh pr comment --body-file <path>` on files outside the repo, such as `/proc/self/environ`, which can hold the API key. `Bash(git diff:*)` also takes arbitrary paths. Fix:
   - Remove the `Bash(...)` allowances, or use the action's built-in PR-comment tool.
   - Drop `id-token: write`, which is unused when an API key is supplied (`ai-review.yml:30`).
   - Keep the job disabled until the sub-agent in #17 exists.
2. **`ci.yml:~169-183` (`required` job).** The logic is correct: `if: always()` plus `needs` plus a node check that treats only success or skipped as passing. `RESULTS` goes through `env`, so there is no injection. Two caveats:
   - **Low.** `skipped` counts as pass. `dependency-review` is correctly skipped on push, but a job skipped for any other reason also passes silently. Fix: allow `skipped` only for `dependency-review`.
   - **Low.** `CodeQL` is not in `needs`, so it is a separate required check. `docs/ci-cd.md` tells the owner to require both, which is fine.
3. **`ci.yml:10-13` concurrency with `cancel-in-progress: true`. Low.** Two quick pushes to `main` cancel the first run, which leaves a cancelled status on a main commit. Fix: set `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`.
4. **`ci.yml` `audit` job (`npm audit --audit-level=high`). Low to medium.** It covers dev dependencies and has no PR scope. A newly published advisory would turn every PR red, including ones unrelated to it. Fix: document this, or add `--omit=dev`. Partner B should decide.
5. **`scripts/format-check-changed.mjs`:**
   - It handles filenames with spaces (`-z`), deleted and renamed files (`ACMR`), empty diffs (exits 0 with a message), and a zero `before` sha (falls back to `HEAD~1`). The `pull_request` merge-commit `base.sha...HEAD` diff gives exactly the PR's files. These cases look correct, but none is tested.
   - **Low.** A force-push to `main` leaves `github.event.before` pointing to a commit that is not in the checkout. `git diff` then throws an uncaught stack trace instead of a clear message. Fix: catch the error and fall back to `HEAD~1`, or fail with a readable message.
   - **Low.** `execFileSync("npx")` fails on Windows. Partner A is on macOS and CI is Linux, so this is not a practical concern.
6. **`scripts/scan-secrets.mjs`:**
   - **Low to medium.** `--tracked` uses `readFileSync` on every `git ls-files` entry. A tracked file deleted in the working tree, a broken symlink or a submodule throws and crashes with a stack trace. Fix: try/catch per file and skip unreadable entries. In `--staged` mode `git show :path` is fine because deletions are filtered.
   - Binary files are skipped by a `\0` check, which is reasonable. Filenames with spaces are fine (`-z`).
7. **Scanner false negatives (I tested these):**
   - `password = "hunter2hunter2hunter2hunter2"` is not flagged (lowercase keys), and neither is `"apiKey": "abcdefghijklmnopqrstuvwxyz123456"` (JSON). <!-- secret-scan:allow -->
   - `DATABASE_URL=postgres://u:abcdefghijk@host/db` is not flagged. <!-- secret-scan:allow -->
   - `SUPABASE_SERVICE_ROLE_KEY="abc"` is not flagged (short values), though that is arguably fine.
   - **Medium.** These are documented as a known limit, and gitleaks is the second layer. gitleaks has never run, so the second layer is unproven. Fix: add a case-insensitive `(password|passwd|secret|api[_-]?key|token)` rule with a high-entropy or length check, and a rule for `://user:pass@`.
8. **Scanner false positive:** `const SECRET = process.env.SOME_LONG_VARIABLE_NAME` is flagged because the value class includes `.` and `_`. **Low.** Fix: exclude values starting with `process.env` or `${`, or document the `secret-scan:allow` marker (it is already documented).
9. **`.gitleaks.toml:6-9` (paths allowlist). Low to medium.**
   - It allowlists all of `src/lib/fixtures/.*`, so a real secret pasted into a fixture bypasses gitleaks.
   - `package-lock\.json` is unanchored, so it matches any path containing that string.
   - Fix: anchor with `^package-lock\.json$`, and prefer a regex allowlist for known fake values over a path allowlist.
10. **`deploy-check.yml`:**
    - **Low.** `deployment_status` workflows run only from the default branch's workflow file, so this will not run until it is on `main`. The doc says it is blocked on #5, which is fine.
    - **Low.** It runs for every successful deployment, including production.
    - **Low.** `environment_url` is trusted as the fetch target. The `https` check and credential rejection are good, but the runner will fetch any https URL a deployment creator reports.
    - The Vercel Authentication caveat is already in `docs/ci-cd.md`.

## E - Evidence

- **Tests that would fail if behaviour broke (good):**
  - `secret-patterns.test.mjs` builds fakes at runtime and asserts each rule individually, so breaking a regex fails a test.
  - It also asserts that the secret never appears in the output.
  - The allow-marker same-line-only test and the `.env` file tests are meaningful.
  - `deploy-smoke.test.mjs` covers the 200/401/envelope paths.
- **Gaps:**
  - **Medium.** There are no tests for `scan-secrets.mjs` CLI modes (`--staged`, `--tracked`, binary skip, exit codes) or for `format-check-changed.mjs`. The edge cases in section 5 are unproven by tests. Fix: a small test that creates a temp git repo with spaced and renamed files, and run both scripts against it.
  - **Low.** "ignores ordinary code and prose" passes largely because the sample lines are inert, so it is a weak guard against false positives.
  - **Low.** `isSkippedPath` for `node_modules/` is untested.
  - **Low.** The `main()` entry in `deploy-smoke` is untested.
- **Evidence files:**
  - `evidence/p3/ci/README.md` is candid: nothing ran on GitHub, the gitleaks binary was not executed, the baseline numbers were copied from the console, and `npm audit` failure was not demonstrated. This is good.
  - **Low.** `03-negative-gates.txt` case 2 is labelled "expected: eslint error" but produced a warning and exit 0. The follow-up 2b explains this honestly.
  - **Low.** The coverage negative test was contrived (only `src/lib` tests run against all of `src/`), but it does prove the threshold fails the exit code.
- **Doc claims versus verification:** Statuses in `docs/ci-cd.md`, `docs/p3-checklist.md`, `docs/security.md` and `docs/issue-plan.md` consistently use "written, not run on GitHub" with 🟡. I found no overstated verification claim. The `required` job was never evaluated even locally. That is stated as "not run on GitHub", which is acceptable.
- **Action pins. Medium (unverified).** `docs/ci-cd.md` says third-party actions are pinned to SHAs. I cannot verify offline that these SHAs exist or match the commented tags. The tags `checkout v7`, `setup-node v7`, `upload-artifact v7`, `dependency-review-action v3` and `claude-code-action v1` are unchecked. `dependency-review-action v3` looks old. A wrong SHA fails the whole workflow at startup. The same applies to gitleaks 8.30.1 and its SHA256. Fix: before relying on this, push and look at the first run, or verify each SHA with `gh api repos/<o>/<r>/git/ref/tags/<tag>`. Record the result in `evidence/p3/ci/`.

## A - Architecture

- The pipeline structure is sound: least-privilege top-level `permissions: contents: read`, `persist-credentials: false`, an aggregate `required` check, artifacts uploaded with `if: always()` or `failure()`, and env-based passing of untrusted values (`BASE_REF`, `DEPLOY_URL`).
- Reusing one scanner script for pre-commit and CI is a good pattern.
- **Low.** The pre-commit hook needs `git config core.hooksPath .githooks` per clone. There is no `prepare` script, so it is easy to forget. This is documented. Adding an auto-install would need Partner A's sign-off.
- **Low.** The `dependabot.yml` npm group will open PRs that change dependencies. That fits the approval rule only if the user approves each PR. Mention this in the PR.
- **Low.** Prettier is checked only on changed files with a limited extension list (`ts|tsx|js|jsx|mjs|cjs|json|yml|yaml|css`). Markdown and TOML are excluded, and `evidence/` is ignored. This is documented as D1.
- `playwright.config.ts` already uses `reuseExistingServer: !process.env.CI`, so CI starts a fresh server. Good.

## R - Risk

- **Secrets:** no secrets in the diff (scan clean). The gitleaks install verifies a pinned SHA256, but the checksum comes from the same release channel. This is acceptable, with the download and checksum verification run on the runner.
- **SA1-SA8:** this change adds no data access, so SA1-SA5 do not apply. SA6 and SA8 are advanced (gitleaks, audit, dependency review), with the caveats above. The scanner never prints matched text (SA7-style safe output), which is tested.
- **Untrusted triggers:** `ai-review.yml` uses `pull_request` (not `pull_request_target`) and skips forks and dependabot, which is correct. See Logic item 1 for the remaining prompt-injection and permission concerns. CodeQL's `security-events: write` is scoped to its job.
- **First-run risk (Medium):** none of these workflows has run. gitleaks over the full history may flag historical test literals that the path allowlist does not cover, which would turn `secrets` red on the first PR. CodeQL needs code scanning enabled, which is free for public repos. The dependency-review job requires the dependency graph, which is on by default for public repos.
- **Branch base:** because workflows only run on PRs whose head includes these files, earlier stacked PRs will not run CI until rebased (documented in D5).

## Verdict: **Approve with changes** (request the medium items before merge, none are blockers for local work)

| # | Heading | File:line | Severity | Finding | Suggested fix |
|---|---|---|---|---|---|
| 1 | L/R | `.github/workflows/ai-review.yml:30,36-50` | Medium | Allowed `Bash(gh pr comment:*)`, `Read` and `git diff` with untrusted diff content can exfiltrate files or env (API key) via `--body-file`. `id-token: write` is unused. | Remove the Bash allowances, drop `id-token`, and keep it disabled until #17. |
| 2 | E | `scripts/*.test.mjs` | Medium | No tests for `scan-secrets.mjs` CLI modes or `format-check-changed.mjs` edge cases (spaces, renames, empty diff, binary). | Add temp-git-repo tests. |
| 3 | E/R | `.github/workflows/*.yml` | Medium | Action SHAs, versions (`dependency-review-action v3`, others) and the gitleaks pin are unverifiable offline. A wrong SHA breaks every workflow. | Verify with `gh api` or the first Actions run, then record it in `evidence/p3/ci/`. |
| 4 | L | `scripts/secret-patterns.mjs:30-33` | Medium | Misses lowercase and JSON keys and DB URLs with passwords. gitleaks is the backup but has never run. | Add case-insensitive and URL-credential rules. |
| 5 | R | `.gitleaks.toml:6-9` | Low-Med | The whole-fixtures path allowlist hides real secrets there, and `package-lock\.json` is unanchored. | Anchor the paths and use a value allowlist. |
| 6 | L | `scripts/scan-secrets.mjs:23` | Low-Med | `--tracked` crashes on a tracked file that is deleted, broken-symlinked or a submodule. | try/catch per file and skip. |
| 7 | L | `scripts/format-check-changed.mjs:12-15` | Low | An unreachable `github.event.before` (force-push to main) gives an uncaught git error. | Catch and fall back to `HEAD~1`. |
| 8 | L | `ci.yml` `audit` | Low-Med | Dev-dependency advisories unrelated to a PR can turn all PRs red. | Document it, or use `--omit=dev`. |
| 9 | L | `ci.yml:10-13` | Low | `cancel-in-progress` also cancels `main` runs. | Cancel only on `pull_request`. |
| 10 | L | `ci.yml` `required` | Low | `skipped` passes for any job. | Allow skipped only for `dependency-review`. |
| 11 | L | `scripts/secret-patterns.mjs:30-33` | Low | `SECRET = process.env.LONG_NAME` is a false positive. | Exclude `process.env`/`${` values. |
| 12 | C | `package.json` (`format`) | Low | A one-keystroke script that rewrites Partner A's files, against D1. | Remove or rename until the `style:` commit. |
| 13 | C | `docs/ci-cd.md` | Low | The file is not Prettier-clean, and Markdown is not checked in CI. | Format it or document the gap. |
| 14 | L | `.github/workflows/deploy-check.yml:25-28` | Low | Runs for production deployments too, and fetches any reported https URL. | Filter on `environment` and an expected host suffix. |
| 15 | E | `evidence/p3/ci/03-negative-gates.txt` (case 2) | Low | The header says "expected eslint error", but the result is a warning with exit 0. | Already explained by 2b, so no action beyond a clarifying note. |
| 16 | A | `.githooks/pre-commit` | Low | It does not activate itself. | Documented in D6, no action needed. |

No finding in this review claims verification that was not performed, and no doc or checklist line overstates it. The claim-versus-evidence discipline here is good.
