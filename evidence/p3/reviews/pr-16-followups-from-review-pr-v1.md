# Follow-ups on #16 from the `/review-pr` V1 test run

Source: the two blind V1 reports on `ab6c3fd` (kept on branch `p3/17-review-pr` under
`evidence/p3/reviews/review-pr-v1-test1-*.md`). These are findings that the earlier independent
review of #16 had not raised. Each was checked against the repository before acting.

| Finding | Check | Resolution |
| --- | --- | --- |
| Prettier approval not recorded | not in `docs/ci-cd.md` | **Fixed:** "Approvals and deferrals" section. The approval was given by the user in conversation. |
| Required check name `CodeQL` is wrong | job name is `Analyze (javascript-typescript)` | **Fixed** in `docs/ci-cd.md`. Never exercised on GitHub. |
| `playwright-report/` uploaded, never produced | reporter is `list` only | **Fixed:** path removed from `ci.yml`. |
| `.mts` not format-checked | extension list | **Fixed:** `mts`, `cts` added. |
| deploy-smoke has no fetch timeout | `fetch` calls | **Fixed:** 15 s `AbortSignal.timeout`; new unit test. |
| Rubric items 7/8 have no Actions deploy stage | workflows | **Documented as deferred to #5**, not done. |
| README refers to `05-…` | file exists since `19673c4` | **No change needed** at HEAD. |
| `.envrc` / `settings.local.json` not in the forbidden list; `prepare` hook script; `playwright` retries | not changed | **Deferred:** `prepare` and CI retries need Partner A's agreement; scanner list can be extended later. |

Local checks after these edits: `npx vitest run scripts` 33 tests pass (was 32); lint `--max-warnings 0`
passes; typecheck passes; scan of 212 tracked files clean. Not run on GitHub.
