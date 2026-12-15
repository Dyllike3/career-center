# CodeQL high-severity remediation — local validation complete, remote clearance pending

## Exact finding and root cause

[PR #24 CodeQL security check 151541399257](https://github.com/Dyllike3/career-center/runs/151541399257) failed despite a successful analysis workflow. It reports one high-severity alert: **Incomplete string escaping or encoding**, rule `js/incomplete-sanitization`, at original `e2e/helpers.ts:24`, columns 39–51, on head `7caa91851f64ceeda48b951a4345bd965f2cbec9`. The latest branch-alert API also contains the equivalent second expression at original line 25, columns 46–58: [alert #1](https://github.com/Dyllike3/career-center/security/code-scanning/1) and [alert #2](https://github.com/Dyllike3/career-center/security/code-scanning/2). The failed check's annotation count is one; the later alert snapshot contains two records for the same root cause. Both locations are removed by this fix. The synthetic merge-ref SHA in the alert metadata is GitHub's analysis candidate, not a performed merge.

`signIn` converted `next` into a regex by escaping only slash characters. Backslashes, alternation and other regex syntax remained active. The suffix-only expression could also accept a different path or origin. The affected code is a Playwright login helper, not a production request sanitizer; no production exploit path was demonstrated. It is still a genuine validation defect and can make security-sensitive E2E assertions pass incorrectly.

## Fix and genuine TDD

The helper resolves a destination URL against the login-page URL before login, waits on literal full-URL equality, and asserts the exact destination string. It creates no regex from input and requires no custom escaping or new dependency. Both affected expressions are replaced; no CodeQL rule, annotation, gate or alert is suppressed/dismissed.

- Documentation commit `c8ec752`: preserves the 20 original updates, adds the security-status correction and updates `docs/security.md` (21 files). The pre-edit 20-file snapshot/patch was saved outside the repository under `/tmp/career-security-recovery/`.
- RED `f840b47`: six-regression suite began with four tests; wrong-origin and wrong-path tests failed, two passed. Genuine output `01-red.txt`.
- Additional RED `38632d3`: literal-backslash and query-alternation cases added before the implementation changed. Four failed, two passed out of six. Genuine output `02-red-additional.txt`.
- GREEN: six tests pass with exact URL matching. `03-green-regression.txt`. The final commit contains the minimal helper change and genuine validation evidence; no unnecessary refactor is claimed.

Regression coverage: default success; literal metacharacter query; literal backslash; wrong query accepted by regex alternation; wrong path suffix; wrong origin. Tests import the actual helper and simulate both URL-verification boundaries. Full Playwright tests exercise the helper with the real browser/runtime. The regression tests changed no production auth rules.

## Full validation actually executed

| Check | Result | Evidence file in this folder |
| --- | --- | --- |
| Typecheck | Pass, including generated route types | `04-typecheck.txt` |
| Strict lint | Pass, zero warnings | `05-lint.txt` |
| Full tests/coverage | 653 tests, 60 files; 94.47% lines, 92.37% statements, 86.34% branches, 94.26% functions; 70% all-metric gate passes | `06-coverage.txt`, `coverage-summary.json` |
| Production build | Pass, not deployment | `07-build.txt` |
| Full parallel E2E, fresh CI test server | 22/22, no added retries/sleeps/timeouts | `08-e2e.txt` |
| npm audit | Zero vulnerabilities | `09-npm-audit.txt` |
| Gitleaks | 8.30.1 official darwin_arm64 archive checksum verified; full committed history, 105 commits, no leaks | `10-gitleaks-history.txt` |
| Hook self-tests | 20/20 expected outcomes; deliberately failing probes are not a suite failure | `11-hooks.txt` |
| Code/evidence JSON formatting | Pass | `12-format.txt` |
| Staged repository scanner / Gitleaks diff scan / whitespace and documentation links | Results saved before final commit | `13-final-staged-scans.txt`, `14-documentation-verification.txt` |

Coverage configuration still measures application source, not e2e/scripts; the six actual-helper regressions run in the full suite but do not inflate app coverage. Existing Next dev-server aborted/ECONNRESET messages remain in the passing E2E log. No permanent-flake-elimination claim is made.

## Correct release status and required remote verification

CI tests/dependency/build checks passed on the old published head; CodeQL analysis completed, **but the separate security check failed**. The local fix is validated, but **remote security status is unresolved until the user pushes and the separate CodeQL security check passes**. Local CodeQL CLI analysis was not run (tool unavailable); source removal plus tests are not presented as remote alert clearance. Do not dismiss the existing alerts or infer closure from a green analysis job.

After the manual push: verify the exact remote head, rerun/observe CI, Dependency Review, Gitleaks and both CodeQL analysis/security conclusions; confirm both affected locations no longer produce open alerts on the new PR candidate. If the security check still fails, investigate without suppression. New pushes may invalidate earlier approvals; recheck reviews against current heads.

Live Supabase/RLS/Vercel/real-provider verification remains pending. No push, merge, service activation or repository setting change is performed by this remediation.
