# Demo AI quota 429: regression tests

Branch `p3/21b-quota-route-tests` (worktree `E:\career-center-wt\quota-route-tests`),
based on `9475c2f` (merge of PR #32).

- Start: 2026-12-14T21:52:27-08:00
- End: 2026-12-14T21:54:16-08:00. This is the last timestamp recorded before
  the docs commit.

## Why

The independent AI review of PR #32 found that the quota path had no real tests.
The finding was confirmed:

- The test `src/server/llm/openai.test.ts` "does not contact OpenAI when no quota
  reservation is available" asserted only the parent class `LlmUnavailableError`.
  A regression that threw the generic error (503 instead of 429) still passed.
- The `fail(429, "ai_unavailable", …)` branch in
  `src/app/api/resume-import/extract/route.ts` had no route test.

## What changed (test-only)

The `test(llm)` commit `9772037` changes only these two files:

- `src/server/llm/openai.test.ts`: the quota test now asserts
  `LlmQuotaExceededError`.
- `src/app/api/resume-import/resume-import.test.ts`: a new test, "demo quota
  exhausted → 429 ai_unavailable, generic message, no upstream detail, nothing
  saved". It follows the existing pattern in that file (memory backend, dev
  session cookie, `setLlmClientForTests`). The fake client throws
  `LlmQuotaExceededError` with a planted upstream-detail message. The test
  asserts:
  - status 429;
  - code `ai_unavailable`;
  - the exact generic message;
  - the planted detail is not in the response body or in `console.error` calls;
  - the profile is still empty.

Production code is unchanged. `04-restored.txt` shows an empty
`git diff --stat` for both production files.

There is no RED step. These tests cover behavior that already exists, so they
passed on the first run. The mutation checks below show that they guard that
behavior.

## Runs (real output in this folder)

| File | Command | Result |
| --- | --- | --- |
| `01-pass.txt` | `npx vitest run --reporter=verbose src/server/llm/openai.test.ts src/app/api/resume-import/resume-import.test.ts` | 2 files, 25 passed (25), exit 0 |
| `02-mutation-provider.txt` | same, after changing `openai.ts` so the quota branch throws `new LlmUnavailableError("x")` | 1 failed, 24 passed (25), exit 1. Failure: `expected Error: x to be an instance of LlmQuotaExceededError` |
| `03-mutation-route.txt` | same, after deleting the `LlmQuotaExceededError` → 429 branch from the resume extract route | 1 failed, 24 passed (25), exit 1. Failure: `expected 503 to be 429` |
| `04-restored.txt` | `git checkout -- <file>` for both, then `git diff --stat` and the same run | production diff empty; 25 passed (25), exit 0 |
| `05-validation.txt` | `npm run typecheck`, `npm run lint`, `npm test` | typecheck exit 0; lint exit 0; `npm test`: 62/63 files and 746/750 tests passed, exit 1 (see below) |

`npm run test:e2e` was not run, because another session was using port 3100.

### Known failure in `npm test`, not related to this change

All 4 failures are in `scripts/cli.test.mjs` > `format-check-changed.mjs`. Each
one fails with
`EPERM: operation not permitted, symlink '…\node_modules' -> '…\Temp\cc-cli-…\node_modules'`.
That is a Windows symlink permission limit on this machine. This change does not
touch `scripts/` (the `git diff --stat -- scripts/` check in `05-validation.txt`
is empty). The same EPERM error appears in earlier evidence:

- `evidence/p3/qa-fixes/validation/test.txt`
- `evidence/p3/tdd/issue-19-login-redirect/03-validation.txt`
- `evidence/p3/tdd/issue-20-evidence-link-validation/02-green.txt`

A rerun of only that file (appended to `05-validation.txt`) gave the same 4
failures.

## Commits

1. `9772037` test(llm): guard the demo quota 429 path with provider and route assertions
2. docs(llm): quota 429 regression-test evidence (this README and the run logs)

## Follow-up for Partner B

`src/app/api/jobs/[id]/extract-requirements` (Job Center, Partner B's reserved
feature) has the same kind of quota-to-429 mapping and needs a route test like
this one. It was intentionally not written here; Partner B should add it.
