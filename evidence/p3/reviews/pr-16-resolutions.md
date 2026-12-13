# Resolutions for the independent review of #16 (`pr-16-clear-review.md`)

Written by the writing session (Partner B's Claude Code), 2026-12-13. Verdict of the review:
approve with changes. "Fixed" means changed in the follow-up commit and checked locally; it does
not mean verified on GitHub Actions, which has not run.

| # | Finding | Resolution | Evidence |
| --- | --- | --- | --- |
| 1 | AI review could be steered to exfiltrate files via Bash allowances | **Fixed.** Bash tools and `id-token: write` removed; read-only `Read,Grep,Glob` plus the action's sticky comment. Open risk: what the reviewer sees of the diff without a shell is untested (workflow stays disabled; test on a throwaway PR in #17). | `ai-review.yml` |
| 2 | No tests for the CLI scripts | **Fixed.** `scripts/cli.test.mjs` runs both scripts in temporary git repos (spaces in names, staged vs unstaged, `.env.local`, binary, deleted tracked file, missing base, all-zero base, deleted files). | `07-…` |
| 3 | Action pins and gitleaks checksum unverifiable | **Fixed (verified read-only).** Every pinned SHA matches its tag on GitHub, and the gitleaks checksum matches the published file. This proves the pins exist; it does not prove the workflows run. | `06-action-pins.txt` |
| 4 | Scanner misses lowercase/JSON credentials and URL passwords | **Fixed.** Two rules added with tests. Still regex-based; gitleaks (not yet run) is the second layer. | `secret-patterns.test.mjs` |
| 5 | gitleaks fixture allowlist and unanchored lockfile path | **Fixed.** Fixtures are no longer allowlisted; lockfile path anchored. Risk accepted: first gitleaks run may flag a harmless fixture and need a targeted entry. | `.gitleaks.toml` |
| 6 | `--tracked` crashes on deleted or unreadable tracked files | **Fixed** with per-file try/catch, tested. | `cli.test.mjs` |
| 7 | Missing base commit crashes the format check | **Fixed.** Falls back to `HEAD~1` with a warning, tested. | `cli.test.mjs` |
| 8 | Dev-dependency advisories can redden unrelated PRs | **Accepted and documented** in `docs/ci-cd.md`. Dev dependencies stay in scope; `--omit=dev` is a one-line change if it becomes noisy. | `docs/ci-cd.md` |
| 9 | `cancel-in-progress` cancels `main` runs | **Fixed.** Only cancels on `pull_request`. | `ci.yml` |
| 10 | `skipped` counted as success for any job | **Fixed.** Only `dependency-review` may be skipped. Not exercised on GitHub. | `ci.yml` |
| 11 | `SECRET = process.env.X` false positive | **Fixed**, tested. | `secret-patterns.test.mjs` |
| 12 | `format` script rewrites Partner A's files | **Fixed.** Script removed; docs say how to run the later `style:` commit. | `package.json` |
| 13 | `docs/ci-cd.md` not Prettier-clean | **Fixed** by formatting that file; Markdown is documented as not checked in CI. | `docs/ci-cd.md` |
| 14 | `deploy-check` runs for production and any reported https URL | **Deferred.** The production host is unknown until #5. Revisit with Partner A (filter on environment and host suffix). The https and no-credentials checks stay. | `deploy-check.yml` |
| 15 | Negative test 2 header said "expected eslint error" | **Accepted.** The follow-up case 2b in the same file records the finding and the fix; the log is not rewritten. | `03-negative-gates.txt` |
| 16 | Pre-commit hook needs manual activation | **Accepted.** Documented in D6; auto-install would need Partner A's agreement. | `docs/ci-cd.md` |

Review observations that were already true and need no action: no Partner A feature code touched;
only the approved `prettier` dependency added; AI review off by default; no Vercel config.
