> **Security correction (2026-12-14):** CodeQL analysis completed successfully, but the separate [CodeQL security check 151541399257](https://github.com/Dyllike3/career-center/runs/151541399257) failed with a high-severity `js/incomplete-sanitization` finding in `e2e/helpers.ts`. PR #24 is **not security-green**. The finding must be fixed and the separate security check rerun successfully; workflow success alone is insufficient. Historical success snapshots below describe workflow execution, not absence of security alerts.

# P3 evidence index (Partner A and B)

Current status: [2026-12-14 remote CI and genuine human reviews](submission-readiness/README.md). Earlier counts and failed runs below are historical snapshots. [A/B integration evidence](ab-integration/) and [publication mapping](publication/) preserve both histories. B TDD/recovery/review folders and original Claude skill run `skills/issue-11/` are retained. Codex takeover is not Claude skill use.

Everything here was produced by real commands in real sessions. Files are not
edited after the fact except to append. Homework evidence (`evidence/skill-v1/`,
`evidence/skill-v2/`, `evidence/mcp/`) is archived and untouched.

| Area | Folder / file | What it shows |
| --- | --- | --- |
| Baseline | [`baseline/`](baseline/) | Tests, typecheck, lint, and E2E on `main` before P3 work (74 unit, 4 E2E). |
| Hooks | [`hooks/`](hooks/) | `test-hooks.mjs` runs (17/18 with a real bug found, then 20/20 after the fix) and live firings of all three hooks during the session, including false positives. |
| Auto-memory | [`memory/`](memory/) | Snapshot of Partner A's memory files created during the kickoff. A later session (2026-12-13) loading the memories, reading them and acting on them, plus the end-of-session snapshot (`02-recall-2026-12-13.md`, `03-…`). |
| TDD #2 auth/profile | [`tdd/issue-2-auth-profile/`](tdd/issue-2-auth-profile/) | `01-red` (64 failing), `02-green`, `03-refactor`, `04-after-review-fixes` (167 tests, 84.7 % lines, 8 E2E). |
| TDD #3 resume import | [`tdd/issue-3-resume-import/`](tdd/issue-3-resume-import/) | `01-red` (39 failing), `02-green` (206 tests, 9 E2E), `03-refactor` (209, 87.0 % lines), `04-after-review-fixes` (222, 87.2 % lines, 9 E2E). |
| TDD #4 adaptive interview | [`tdd/T6/`](tdd/T6/) | `01-red` (51 failing), `02-green` (274), `03-refactor` (284), `04-after-review-fixes` (7 failing before, 294 after). |
| TDD #6 experiences & projects | [`tdd/T7/`](tdd/T7/) | Done by hand, not a skill run. `01-red` (29 failing), `02-green` (325), `03-refactor` (330; **tests only, no production refactor**), `04-after-review-fixes` (3 failing before, 338 after), `05-validation` (typecheck, lint, 338 tests at 90.73 % lines, 11 E2E, build), browser check with 1 screenshot. |
| TDD #8 release readiness | [`tdd/T8/`](tdd/T8/) | `/auth/confirm`, done by hand. `01-red` (missing modules + 1 failing), `02-green` (351), **no refactor step** (nothing to refactor; not claimed), `04-after-review-fixes` (2 failing before, 356 after), `validation-3bb545a-e2e-failed.txt` (an E2E race, fixed in `0bd1612`), `05-validation` (typecheck, lint, 356 tests at 93.35 % lines, 11 E2E, build). |
| Independent AI reviews | [`reviews/`](reviews/) | Verbatim reviews by a separate sub-agent for #2, #3, T6 (#4), T7 (#6) and T8 (#8), with a resolution table for each finding. These are **not** human reviews. |
| Playwright MCP | [`mcp-checks/`](mcp-checks/) | Agent-driven browser check of Resume Import with two screenshots. |
| Worktrees | [`worktrees/log.md`](worktrees/log.md) | Commands that created the `resume-import` and `adaptive-interview` worktrees, and their state afterwards. |
| Skill runs | [`skills/T6/`](skills/T6/) | The user's `/implement-feature T6` run (skill V3), 2026-12-13: report, final validation (and two earlier failed runs), Playwright MCP browser check with 3 screenshots, rendered session transcript. |
| Final production QA (2026-12-14) | [`final-qa/`](final-qa/README.md) | Playwright MCP run against production with an owner-signed-in account: 27 checks, two real OpenAI extractions (both 200, saved only after selection), 11 redacted screenshots, findings QA-1..QA-7, blockers. |
| /review-pr on PR #32 | [`reviews/pr-32-summary.md`](reviews/pr-32-summary.md) | User-invoked `/review-pr` V3 with the named `pr-reviewer` and `security-reviewer` agents; verified findings, [resolutions](reviews/pr-32-resolutions.md). |
| /review-pr on the final-delivery branch | [`reviews/pr-final-delivery-summary.md`](reviews/pr-final-delivery-summary.md) | User-invoked `/review-pr` V3 (`origin/main...p3/21-final-delivery` @ `93ef496`), both named agents "approve with changes"; run from the writing session (caveat in the summary); [resolutions](reviews/pr-final-delivery-resolutions.md). |
| Final REVISE pass (opt-in resume proposals, guarded profile drafts) | [`final-revise/README.md`](final-revise/README.md) | TDD in [`tdd/final-resume-opt-in/`](tdd/final-resume-opt-in/) and [`tdd/final-skill-edit-drafts/`](tdd/final-skill-edit-drafts/) (incl. E2E and review-test mutation runs); named-agent reviews and [resolutions](reviews/final-revise-resolutions.md). |
| Local `claude -p` | [`claude-p/`](claude-p/README.md) | Genuine headless review under the subscription login, plus the documented CI auth options. Not a GitHub Actions run. |
| Parallel worktrees | [`worktrees/2026-12-14-final-parallel.md`](worktrees/2026-12-14-final-parallel.md) | Two sub-agents in two worktrees at the same time, with overlapping commit timeline; TDD in [`tdd/final-home-modules/`](tdd/final-home-modules/README.md) and mutation-checked tests in [`tdd/final-quota-429-tests/`](tdd/final-quota-429-tests/README.md). |
| Final gates | [`final-delivery/`](final-delivery/) | npm ci, format, lint, typecheck, coverage, E2E, build, secrets, audit on the merged final-delivery tip. |

## Commit hashes for the TDD cycles

| Issue | RED | GREEN | REFACTOR | Review fixes |
| --- | --- | --- | --- | --- |
| #2 auth, isolation, profile | `69bb0ef` | `1b88bdb` | `ce43ad7` | `9366b00` |
| #3 AI resume import | `1fb251f` | `b8416ae` | `687335c` | `c465d7a` |
| #4 adaptive interview (T6) | `d3b8075` | `ed565d5` | `1fa582a` | `b52c8b0` |
| #6 experiences & projects (T7) | `30ee12d` | `b9ce718` | `a18a259` (test-only, see note) | `bdce511` |
| #8 email confirmation (T8) | `dacae98` | `6a0b403` | none (see note) | `3bb545a` |

Note on #8: no production refactor followed GREEN, and none is claimed. The `/auth/confirm` case in `src/proxy.test.ts` already passed at RED; it is a characterization test, not RED evidence.

Note on #6: the third commit added tests (Supabase repository paths and the E2E) and changed no production code. No production refactor was needed after GREEN, and none is claimed.

## Not evidence (yet)

- Partner B implementation commits, AI review records and manually submitted human reviews now exist; see the current snapshot. Historical standup templates remain unfilled and are not fabricated evidence.
- Supabase, RLS, the Anthropic provider, and Vercel have **not** been run
  against real services (no credentials on this machine).

## CodeQL security correction and remediation

The analysis workflow succeeded but separate security check failed. [Alert metadata, genuine RED/GREEN regression and full local validation](security-codeql/README.md). Remote clearance remains pending after manual publication. Historical workflow-success snapshots are preserved and are not proof of a security-green PR.

## Issue #35 / QA-1 follow-up

[Concise grounded JD names and explicit legacy corrections](issue-35/README.md): genuine RED/GREEN/REFACTOR, 792 tests, 32 parallel E2E, 94.83% lines, security checks and separate-context C.L.E.A.R. review. Local evidence only; live model/deployment and human review remain pending.
