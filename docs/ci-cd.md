# CI/CD and security gates (issue #16)

Owner: Partner B. Reviewer: Partner A (`.github/workflows/**` rule in `team-ownership.md`).

**Status key:** **[verified locally]** the command or script was run on a developer
machine and the output is saved in `evidence/p3/ci/`. **[not run on GitHub]** the
workflow file exists but has never executed on GitHub Actions, because nothing has been
pushed yet. Treat every such item as unverified until a real Actions run is linked in
`evidence/p3/ci/`.

## Pipeline overview

| Workflow           | Job                 | What it checks                                                                  | Fails when                                                                                                                                                | Status                                                             |
| ------------------ | ------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `ci.yml`           | `quality`           | Prettier on changed files, ESLint (`--max-warnings 0`), TypeScript              | formatting, any lint warning or error, any type error                                                                                                     | commands verified locally; workflow **not run on GitHub**          |
| `ci.yml`           | `test`              | `npm run test:coverage` (Vitest, unit + integration + component + script tests) | a test fails, or lines / statements / functions / branches < 70 %                                                                                         | verified locally; **not run on GitHub**                            |
| `ci.yml`           | `e2e`               | `npm run test:e2e` (Playwright, memory backend, fake LLM, no secrets)           | an E2E test fails (traces uploaded)                                                                                                                       | verified locally; **not run on GitHub**                            |
| `ci.yml`           | `build`             | `npm run build`                                                                 | the production build fails                                                                                                                                | verified locally; **not run on GitHub**                            |
| `ci.yml`           | `audit`             | `npm audit --audit-level=high` (production and dev dependencies)                | a high or critical advisory exists. A newly published advisory can turn unrelated PRs red; fix it by updating the package, or decide to add `--omit=dev`. | verified locally (0 vulnerabilities); **not run on GitHub**        |
| `ci.yml`           | `dependency-review` | new or changed dependencies in a PR                                             | a new dependency has a high-severity advisory                                                                                                             | **not run anywhere** (needs the GitHub dependency graph)           |
| `ci.yml`           | `secrets`           | `scripts/scan-secrets.mjs --tracked`, then gitleaks over the full history       | a secret-looking value or `.env*` file is tracked                                                                                                         | repository scanner verified locally; gitleaks **not run anywhere** |
| `ci.yml`           | `required`          | one summary check for branch protection                                         | any job above failed or was cancelled                                                                                                                     | **not run on GitHub**                                              |
| `codeql.yml`       | `analyze`           | CodeQL SAST, `security-extended` queries, weekly schedule                       | CodeQL reports an alert (visible in the Security tab)                                                                                                     | **not run on GitHub**                                              |
| `ai-review.yml`    | `review`            | AI PR review with the C.L.E.A.R. headings                                       | never fails the build; **disabled by default**                                                                                                            | **not run anywhere**                                               |
| `deploy-check.yml` | `smoke`             | deployed URL: `/` is 200, `/api/me` is 401 `unauthorized`                       | the deployment is unhealthy                                                                                                                               | script verified with unit tests; workflow blocked on #5            |
| `dependabot.yml`   | n/a                 | weekly npm and GitHub Actions update PRs                                        | n/a                                                                                                                                                       | **not run on GitHub**                                              |

Triggers: `pull_request` with no branch filter (our PRs are stacked, so their base is not
`main`) and `push` to `main`. Workflow permissions default to `contents: read`.
Third-party actions are pinned to commit SHAs (the tag is in a comment); Dependabot keeps
them current.

## Decisions (D1–D8) as implemented

| #   | Decision                               | Implementation                                                                                                                                                                                                                                                                                                                                                                                                          |
| --- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Prettier without a whole-repo reformat | `.prettierrc.json` (width 100, trailing commas). CI checks only files changed by the PR (`scripts/format-check-changed.mjs`, base = PR base SHA). A single `style:` commit that runs `npx prettier --write .` should follow once the stacked PRs have merged. There is deliberately no `npm run format` script until then, because it would rewrite Partner A's files. Markdown, TOML, and `evidence/` are not checked. |
| D2  | Public repository                      | CodeQL and dependency review are used.                                                                                                                                                                                                                                                                                                                                                                                  |
| D3  | AI review off by default               | `ai-review.yml` is skipped unless the repository variable `AI_REVIEW_ENABLED` is `true`. See below.                                                                                                                                                                                                                                                                                                                     |
| D4  | Vercel via Git integration             | No Vercel token, no `vercel.json`, no deploy job. `deploy-check.yml` only reacts to the deployment Partner A connects in #5.                                                                                                                                                                                                                                                                                            |
| D5  | Branch base                            | `p3/16-ci-cd` is based on `p3/7-partner-b-handoff`. The workflows only apply to PRs once they are in the PR's head branch. PRs 1–4 will not run CI until this branch (or a rebase onto it) reaches them.                                                                                                                                                                                                                |
| D6  | Pre-commit secrets                     | `.githooks/pre-commit` runs `scripts/scan-secrets.mjs --staged`. Enable once per clone: `git config core.hooksPath .githooks`.                                                                                                                                                                                                                                                                                          |
| D7  | Dependabot                             | Weekly, npm (minor and patch grouped) and GitHub Actions.                                                                                                                                                                                                                                                                                                                                                               |
| D8  | Shared config                          | `vitest.config.mts` (coverage thresholds, script tests) and `eslint.config.mjs` (`coverage/**` ignored). Partner A reviews these in the PR.                                                                                                                                                                                                                                                                             |

## Local commands

| Purpose                                      | Command                                                   |
| -------------------------------------------- | --------------------------------------------------------- |
| Prettier on files changed since a base       | `BASE_REF=<ref> npm run format:check:changed`             |
| Verify pinned action SHAs                    | see `evidence/p3/ci/06-action-pins.txt` (git ls-remote)   |
| Lint exactly as CI does                      | `npm run lint -- --max-warnings 0`                        |
| Coverage gate (70 %)                         | `npm run test:coverage`                                   |
| Scan all tracked files for secrets           | `npm run scan:secrets`                                    |
| Scan the staged files (what pre-commit runs) | `node scripts/scan-secrets.mjs --staged`                  |
| Smoke-test a deployed URL                    | `DEPLOY_URL=https://<host> node scripts/deploy-smoke.mjs` |

`scripts/scan-secrets.mjs` prints the file, line, and rule only, never the matched value.
A harmless fixture line can carry `secret-scan:allow`. Rules cover well-known token shapes, `.env*` files, credential-like quoted literals (case-insensitive, JSON too), and passwords inside URLs. gitleaks (CI) uses `.gitleaks.toml`
and allowlists only `package-lock.json` (anchored); fixtures are scanned like everything else, so the first gitleaks run may need a targeted allowlist entry for a harmless fixture string.

## Security gates (rubric S4)

| Gate                              | Control                                                                                     | Status                                                                                                                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S4.1 Pre-commit secrets detection | `.githooks/pre-commit` plus gitleaks in CI. The Claude Code hooks remain an accident guard. | local scanner verified (`evidence/p3/ci/04-negative-secrets.txt`); gitleaks **not run** (the binary was not executed locally because the sandbox blocked running a downloaded executable) |
| S4.2 `npm audit`                  | `audit` job, threshold high                                                                 | local run: 0 vulnerabilities; **not run on GitHub**                                                                                                                                       |
| S4.3 SAST or security sub-agent   | CodeQL now; the security-reviewer sub-agent is issue #17                                    | CodeQL **not run on GitHub**; sub-agent not built                                                                                                                                         |
| S4.4 Security criteria in DoD     | `security.md` + `conventions.md`                                                            | built earlier                                                                                                                                                                             |
| S4.5 OWASP in `CLAUDE.md`         | `security.md` mapping                                                                       | built earlier                                                                                                                                                                             |

Known limits: the scanner is regex-based and misses secrets without a recognizable
shape. Anything bypassing the local hook is still caught by CI after a push, not before.

## Enabling AI review (needs the owner's approval)

Not enabled. To enable it, the repository owner must decide on the cost and then, in the
GitHub UI only:

1. Add the repository secret `ANTHROPIC_API_KEY` (paid API; budget approval required).
2. Add the repository variable `AI_REVIEW_ENABLED` = `true`.

The job is skipped for fork PRs and Dependabot PRs. The reviewer has read-only file tools and no shell, because the diff is untrusted input and a shell could be steered to read and post files from outside the repository. How much of the diff it can see without a shell is untested and must be checked on a throwaway PR before it is relied on. After #17, replace the
inline prompt with the project's reviewer sub-agent.

## Approvals and deferrals

- **New dependency `prettier` (devDependency):** approved by the user in the D1–D8 decision message
  (recorded here at the independent review's request; the approval was originally given in conversation only).
  SA8: `npm audit` clean locally.
- **Dependabot weekly updates, AI review kept disabled until credentials and costs are approved:** same message.
- **Rubric items 7 and 8 (Vercel preview and production deployment):** not implemented as Actions jobs.
  They depend on the Vercel Git integration set up in #5 (Partner A). `deploy-check.yml` only smoke-tests a
  deployment once one exists; it has never run. Do not count items 7 and 8 as done.

## Settings the owner must apply in GitHub (not done)

- Branch protection on `main`: require the checks `CI required checks` and `Analyze (javascript-typescript)` (the CodeQL job name; the workflow name `CodeQL` is not a check), require
  a review from the other partner, block force pushes.
- Confirm that Actions is enabled and that the dependency graph is on (default for public repos).
- Dependabot security updates (optional).
- If the Vercel preview uses Vercel Authentication, `deploy-check.yml` will receive a login
  redirect instead of the app. Coordinate with Partner A in #5 (protection bypass or an
  unprotected preview).

## Acceptance criteria and where each is proven

| #   | Criterion                                                      | Local proof                     | GitHub proof       |
| --- | -------------------------------------------------------------- | ------------------------------- | ------------------ |
| 1   | Clean PR is green on quality, test, e2e, build, audit, secrets | `01-…`, `02-…`                  | pending first push |
| 2   | Lint or format error turns `quality` red                       | `03-negative-gates.txt` (2b, 4) | pending            |
| 3   | Coverage under 70 % turns `test` red                           | `03-negative-gates.txt` (1)     | pending            |
| 4   | A fake secret is blocked                                       | `04-negative-secrets.txt`       | pending (gitleaks) |
| 5   | A failing E2E turns `e2e` red                                  | `03-negative-gates.txt` (5)     | pending            |
| 6   | CodeQL produces results                                        | n/a                             | pending            |
| 7   | AI review is skipped when disabled                             | by workflow condition only      | pending            |
| 8   | Type error turns `quality` red                                 | `03-negative-gates.txt` (3)     | pending            |

## Independent review (C.L.E.A.R.)

Reviewed in a separate context; the verbatim review and the resolution of every finding are in
`evidence/p3/reviews/pr-16-clear-review.md` and `evidence/p3/reviews/pr-16-resolutions.md`.
Partner A's human review is still required and has not happened.
