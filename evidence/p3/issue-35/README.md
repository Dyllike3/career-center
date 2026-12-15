# Issue #35 — QA-1 concise grounded JD names

Completed locally by OpenAI Codex, December 15, 2026 Pacific. Earlier implementation and PR #34 work were implemented by Claude Code/Partner A; this is not Claude Code skill invocation. Human Partner A review is pending.

## Baseline and scope

- Main fetched at `9475c2fa91bc8ff864d5683fac77731b5e1e0c31`.
- PR #34 fetched at `f777de3549c7288b8bed3162991a9aa5d60d4e43`, branch `p3/21-final-delivery`; rechecked unchanged before delivery.
- Issue branch/worktree: `p3/35-jd-skill-names`, `/Users/fiona/.codex/worktrees/issue-35/career-center`.
- Acceptance criteria were written before implementation: [acceptance.md](acceptance.md).
- App behavior changed only for JD prompt/name acceptance and explicit requirement correction. No production records, migrations, provider/quota code, Partner A navigation guards, dependencies or submission materials were changed.

## Behavior

The prompt requests concise individually grounded skill/qualification names (React / TypeScript) and retains original wording and experience qualifications in source quotes. It preserves genuine multiword names. Exact matching and Unknown classification are unchanged; an exact skill match is not proof that an experience threshold is met.

Phrase proposals remain unchanged and unselected. Known experience/proficiency wrappers cannot be accepted until corrected explicitly. Names/quotes can be reviewed/edited; corrected inputs require a whole-word name in the current description and a verbatim quote.

For an existing phrase: **Correct name → enter the concise skill name → review the original source quote → Save corrected requirement**. A new entry is added using the original importance. The original entry/id/quote remains unchanged; duplicates are skipped. Review both entries, then remove the original separately only if appropriate. Cancel/failure leaves the original intact. A full 50-item job can reject the add; no automatic deletion or rewrite occurs.

The UI enforces correction grounding and always supplies its quote. The server revalidates supplied quotes through existing acceptance. Direct manual API acceptance without a quote remains supported, as before; no new server correction contract is claimed. The wrapper detector is conservative, not a universal semantic validator. Text presence does not prove truth; explicit review remains necessary.

## Genuine TDD history

| Stage | Commit | Actual evidence |
| --- | --- | --- |
| RED | `1b714251ecce5555557cbba7ceb8981564567e44` | [01-red.txt](01-red.txt): 8 failed / 19 passed; missing correction controls, wrong phrase acceptance and missing prompt guidance |
| GREEN | `60e897bd474f69a82d2644ec913caf3a357d6adc` | [02-green.txt](02-green.txt): 116 relevant tests passed; [03-e2e-green.txt](03-e2e-green.txt): QA-1 Chromium passed; [04-quality-green.txt](04-quality-green.txt) |
| REFACTOR | `53c9284418ec6bc8f1f4c5b4eab3321182a3527c` | Shared acceptance transport; [05-refactor.txt](05-refactor.txt): 116 passed |

The first typecheck exposed an unsupported Testing Library `exact` locator option in the new test; it was removed before GREEN. No production workaround was introduced. No RED commit was manufactured retrospectively.

## Complete validation

| Check | Actual result | Evidence |
| --- | --- | --- |
| Unit/integration/component/CLI + coverage | **792 passed**, 65 files, no exclusions; two workers | [11-coverage-final.txt](11-coverage-final.txt) |
| Coverage | **94.83% lines**, 92.79% statements, 87.14% branches, 94.60% functions; original 70% gates unchanged | [coverage-summary.json](coverage-summary.json) |
| Full parallel Playwright | **32 passed**, 2 workers; includes Partner A navigation guard and QA-1 | [08-e2e-full.txt](08-e2e-full.txt) |
| Typecheck, ESLint (zero warnings), CI changed-file Prettier | Passed | [10-quality-hooks-final.txt](10-quality-hooks-final.txt) |
| Hook verification | **20/20 expected outcomes** | [10-quality-hooks-final.txt](10-quality-hooks-final.txt) |
| Production build | Passed | [12-build.txt](12-build.txt) |
| npm audit, all dependencies | **0 vulnerabilities** | [09-security.txt](09-security.txt) |
| Full-history Gitleaks, redacted, all refs | **193 commits scanned, no leaks** at implementation/refactor stage | [09-security.txt](09-security.txt) |
| Repository staged/tracked secret checks | Run before final evidence commit, hooks enabled | [13-outgoing-checks.txt](13-outgoing-checks.txt) |
| Independent C.L.E.A.R./security review | No blocking introduced findings; compatibility/concurrency limits recorded | [review.md](review.md) |

The first complete coverage attempt ran concurrently with E2E/quality and timed out in the existing CLI formatter subprocess test at its unchanged 5-second limit: **791 passed / 1 failed** ([06-coverage.txt](06-coverage.txt)). The complete rerun with `--maxWorkers=2` passed all 792 with no timeout changes or skipped tests. Both results are preserved. The final browser suite passed without retries. Git whitespace checking reports trailing spaces in verbatim raw CLI/coverage logs ([13a-raw-whitespace-check.txt](13a-raw-whitespace-check.txt)); those logs remain unedited, and source/docs whitespace checking passes separately.

The QA-1 E2E mocks extraction only; acceptance, persistence, reload and gap analysis use real local routes with memory storage. All other local suites use configured test doubles. No paid calls, live Supabase tests or production mutations occurred. Remote CI, Dependency Review and the separate CodeQL security check for this branch remain unrun until publication; baseline #34 results are not transferred to this head.

## Review and publication

One local [follow-up PR draft](../../../docs/prs/pr-35-jd-skill-names.md) is prepared. No remote PR for `p3/35-jd-skill-names` existed at the final check. Initial mapping: **base `p3/21-final-delivery` / head `p3/35-jd-skill-names`**. If #34 merges preserving its ancestry, recheck and retarget to main; do not remerge historical stacks. No push, remote merge or settings change was performed. The final delivery note outside the repository records the final SHA and manual command without requiring a self-referential commit.
