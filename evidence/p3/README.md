# P3 evidence index (Partner A)

Everything here was produced by real commands in real sessions. Files are not
edited after the fact except to append. Homework evidence (`evidence/skill-v1/`,
`evidence/skill-v2/`, `evidence/mcp/`) is archived and untouched.

| Area | Folder / file | What it shows |
| --- | --- | --- |
| Baseline | [`baseline/`](baseline/) | Tests, typecheck, lint, and E2E on `main` before P3 work (74 unit, 4 E2E). |
| Hooks | [`hooks/`](hooks/) | `test-hooks.mjs` runs (17/18 with a real bug found, then 20/20 after the fix) and live firings of all three hooks during the session, including false positives. |
| Auto-memory | [`memory/`](memory/) | Snapshot of Partner A's memory files created during the kickoff. A later-session recall is **still to capture** (see its README). |
| TDD #2 auth/profile | [`tdd/issue-2-auth-profile/`](tdd/issue-2-auth-profile/) | `01-red` (64 failing), `02-green`, `03-refactor`, `04-after-review-fixes` (167 tests, 84.7 % lines, 8 E2E). |
| TDD #3 resume import | [`tdd/issue-3-resume-import/`](tdd/issue-3-resume-import/) | `01-red` (39 failing), `02-green` (206 tests, 9 E2E), `03-refactor` (209, 87.0 % lines), `04-after-review-fixes` (222, 87.2 % lines, 9 E2E). |
| Independent AI reviews | [`reviews/`](reviews/) | Verbatim reviews by a separate sub-agent for #2 and #3, with a resolution table for each finding. These are **not** human reviews. |
| Playwright MCP | [`mcp-checks/`](mcp-checks/) | Agent-driven browser check of Resume Import with two screenshots. |
| Worktrees | [`worktrees/log.md`](worktrees/log.md) | Commands that created the `resume-import` and `adaptive-interview` worktrees, and their state afterwards. |
| Skill runs | [`skills/`](skills/) | Empty until the user runs `/implement-feature T6` (skill V3) in the adaptive-interview worktree. |

## Commit hashes for the TDD cycles

| Issue | RED | GREEN | REFACTOR | Review fixes |
| --- | --- | --- | --- | --- |
| #2 auth, isolation, profile | `69bb0ef` | `1b88bdb` | `ce43ad7` | `9366b00` |
| #3 AI resume import | `1fb251f` | `b8416ae` | `687335c` | `c465d7a` |

## Not evidence (yet)

- No Partner B commits, reviews, or standups exist. Nothing here claims them.
- Supabase, RLS, the Anthropic provider, and Vercel have **not** been run
  against real services (no credentials on this machine).
