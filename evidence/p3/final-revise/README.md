# Final REVISE pass: validation (local Windows, code at `3786e8f`)

Scope: Resume Import proposals made opt-in (final-delivery review S1) and unsaved Career Profile drafts guarded on internal navigation (Partner B's live finding on PR #34). Raw output is in this folder; every number below is copied from it.

| Gate | File | Result |
| --- | --- | --- |
| Lint | `01-lint.txt` | exit 0 |
| Typecheck | `02-typecheck.txt` | exit 0 |
| Vitest + coverage, full | `03-coverage.txt` | 764 passed, 4 failed (768). The 4 failures are the known Windows `EPERM` symlink cases in `scripts/cli.test.mjs` (username redacted in the log) |
| Vitest + coverage, without `scripts/cli.test.mjs` | `03b-coverage-excl-cli.txt` | 759/759 passed; all files 95.11 % lines, 92.99 % statements, 87.26 % branches, 94.73 % functions. `useLeaveGuard.ts` 100 % lines |
| Playwright E2E, first full run | `04-e2e.txt` | 28 passed, 3 failed: `profile.spec.ts:4` and `portfolio.spec.ts:3` (elements not found within 5 s on a cold dev server) and `job-gap-analysis.spec.ts:11` |
| The 3 failing specs alone | `04b-e2e-failed-specs-alone.txt` | 8/8 passed |
| Playwright E2E, second full run | `04c-e2e-rerun.txt` | 30 passed, 1 failed: `job-gap-analysis.spec.ts:11`, the pre-existing local ordering failure in Partner B's spec (it navigates with `page.goto` straight after the last skill save; also failed on the base in `../final-delivery/05-e2e.txt`). Not counted as a pass |
| Build | `05-build.txt` | exit 0 |
| Prettier, changed code and spec files | `06-format.txt` | clean |
| Secret scan, tracked files | `07-secrets.txt` | 752 files clean |

The first run's `profile.spec.ts:4` and `portfolio.spec.ts:3` failures did not reproduce alone or in the second full run; they are recorded, not hidden. Remote CI at the pushed head is authoritative.

TDD evidence: `../tdd/final-resume-opt-in/` and `../tdd/final-skill-edit-drafts/`.

## Second run after the review fixes (code at `e722136`)

| Gate | File | Result |
| --- | --- | --- |
| Lint | `11-lint.txt` | exit 0 |
| Typecheck | `12-typecheck.txt` | exit 0 |
| Vitest + coverage, without `scripts/cli.test.mjs` | `13-coverage-excl-cli.txt` | 765/765 passed; all files 95.11 % lines, 92.99 % statements, 87.25 % branches, 94.73 % functions |
| Playwright E2E, full | `14-e2e.txt` | 30 passed, 1 failed: `job-gap-analysis.spec.ts:11` again (pre-existing, Partner B's spec). Not counted as a pass |
| Build | `15-build.txt` | exit 0 |
| Secret scan, tracked files | `16-secrets.txt` | 768 files clean |
| Prettier, `.ts`/`.tsx` changed since `db3bf85` | (run in the session, not saved) | clean |

The full Vitest run including `scripts/cli.test.mjs` was not repeated; its 4 Windows-only `EPERM` failures are shown in `03-coverage.txt`.
