# Issue #16 CI/CD evidence (Partner B)

Produced on 2026-12-13 on branch `p3/16-ci-cd` by real local commands. Nothing here comes
from GitHub Actions: **no workflow has run yet, because nothing has been pushed.**

| File | What it shows |
| --- | --- |
| `01-quality-lint-format-secrets-audit.txt` | `lint`, `typecheck`, format check, repository secret scan, `npm audit`. The format check printed "no changed files" because it compares committed changes and nothing was committed yet; it is re-run after the commit in `05-…`. |
| `02-tests-coverage-build-e2e-hooks.txt` | `npm test` (242 tests), coverage (lines 87.24 %, threshold 70 %), `npm run build`, 9 E2E tests, hook self-test 20/20. |
| `03-negative-gates.txt` | Gates failing as intended: coverage below 70 %, lint warning, type error, bad formatting, failing E2E, bad deploy URL. Includes a real finding: a lint *warning* exits 0, so CI now uses `--max-warnings 0` (case 2b). |
| `04-negative-secrets.txt` | Fake secrets built at runtime and staged: the pre-commit script blocks them and never prints the secret. All temporary files were removed. |

## Baseline before this branch (from the session, raw log not saved)

Typecheck and lint clean; 222 tests in 18 files passed; coverage lines 87.24 %, statements
86.64 %, branches 81.44 %, functions 90.17 %; 9/9 E2E passed (11.2 s); hooks 20/20;
MCP handshake listed 25 tools; `npm audit` 0 vulnerabilities. These numbers were copied
from the console, not from a saved file.

## Not verified

- Every GitHub Actions job, CodeQL, dependency review, and the AI review workflow.
- gitleaks: the pinned release archive's SHA-256 was compared with the project's published
  checksums file, but the downloaded binary was not executed here (the sandbox declined it).
- `npm audit` failing on a vulnerable package (no vulnerable package was installed on purpose).
- Branch protection and required checks (repository settings, not changed).
