# P3 Checklist

Status of each rubric item in [`p3-rubric.md`](p3-rubric.md). Updated
2026-12-12 (after Q2 was resolved and the repository was prepared for Partner B).
**P3 is not finished.** Consolidated local audit: `docs/partner-b-delivery-report.md` (2026-12-13). All statuses distinguish local implementation from human/remote verification. Items stay open until verified with evidence.

Key: ✅ done with evidence · 🟡 partly done · ⬜ not started · 🔒 blocked
(credentials or approval) · **B** = Partner B's responsibility.
"Local" means committed on a local branch and not yet pushed, reviewed by a
human, or merged.

## 1. Application Quality (40)

| Item | Status | Evidence / next step |
| --- | --- | --- |
| A1.1 Real problem | 🟡 | Evidence-based career profile, AI resume import with human approval. B's jobs, extraction, gap, portfolio, planner and tracker are implemented locally on issue branches and combined-tested; see delivery report. |
| A1.2 Roles or feature areas | 🟡 | Distinct feature areas (A: profile, import, interview; B: jobs, gap, portfolio, planner, tracker). **Q1 open** with the professor. |
| A1.3 Portfolio quality | 🟡 | Accessible UI, validated APIs,508 combined tests. Human visual/portfolio sign-off remains open. |
| A1.4 Public deployment | 🔒 | **Required, open.** Needs Supabase and Vercel accounts (#5). Steps: [`production-setup.md`](production-setup.md). |
| A1.5 Next.js + DB + auth + Vercel | 🟡 | Written:<br>- Next.js 16 full stack<br>- Supabase auth/DB code, including the email-confirmation route `/auth/confirm`<br>- migrations `0001`/`0002`<br>- three RLS isolation scripts<br>**Unverified** against a real project. Production auth and isolation stay open until `production-setup.md` §1–§3 is run (manual steps in §6). Vercel is not linked. |

## 2. Claude Code Mastery (55)

| Item | Status | Evidence / next step |
| --- | --- | --- |
| C2.1 Modular `CLAUDE.md` | ✅ | `CLAUDE.md` `@imports` five `docs/` modules (commit `9c7b0cf`). |
| C2.2 Auto-memory use | ✅ | `evidence/p3/memory/`:<br>- `01-…`: memories written at kickoff<br>- `02-recall-2026-12-13.md`: a later session (`7015c6de…`) loaded and read them and acted on them, and added its own<br>- `03-…`: the snapshot<br>Optional extra check that only the user can run: ask a fresh session a probing question. |
| C2.3 `CLAUDE.md` evolution | ✅ | `git log -p CLAUDE.md` shows the homework version, then the P3 rewrite. |
| C2.4 Architecture/conventions/testing for Claude | ✅ | `docs/architecture.md`, `conventions.md`, `testing.md`, `security.md`, `claude-workflow.md`. |
| C2.5 Two custom skills | ✅ definitions | `/implement-feature` and `/review-pr` V3 definitions exist. Actual invocation evidence is assessed separately in C2.6. |
| C2.6 Both partners use skills | ⬜ | A T6 invocation and B #11 invocation evidence exist in their original Claude transcripts; Codex execution is separate. Actual /review-pr invocation remains pending. |
| C2.7 Skill iterated from real use | ✅ | V1→V2→V3 with observation tables in `docs/skill-iteration.md`. Archived versions are in `docs/skill-versions/`. |
| C2.8 ≥ 2 hooks | ✅ | `.claude/settings.json`: `protect-files`, `guard-bash`, `lint-changed`. |
| C2.9 Pre/PostToolUse hook | ✅ | All three. Live firings are in `evidence/p3/hooks/03-…`. |
| C2.10 Quality hook | ✅ | `lint-changed.mjs` (PostToolUse ESLint, exit 2). |
| C2.11 MCP via `.mcp.json` | ✅ | Playwright MCP. P3 check: `evidence/p3/mcp-checks/`. |
| C2.12 Custom agent / SDK feature with usage | 🟡 | Reviewer/security definitions and genuine Claude sub-agent simulations on #17; fresh-session registration/invocation open. Separate Codex reviews do not prove Claude custom-agent use. |
| C2.13 Worktree parallel dev (≥ 2 features) | 🟡 | Worktrees for #3 and #4 exist (`evidence/p3/worktrees/log.md`). A completed #3/#4/#6/#8 sequentially in worktrees; B worktrees and separate AI reviews are recorded. Simultaneous human work is not claimed. |
| C2.14 ≥ 2 PRs with writer/reviewer workflow | 🟡 local | Separate writer/reviewer/revision evidence for #12–#15; published draft PRs #16–#23. Human reviews remain open. |
| C2.15 C.L.E.A.R. in PR comments | 🟡 | Q2 resolved (Context, Logic, Evidence, Architecture, Risk) from course lecture 11. Added to `conventions.md` and the PR template. First C.L.E.A.R. AI review: `pr-1-clear-review.md`. **Open:** C.L.E.A.R. comments on GitHub PRs. |
| C2.16 AI disclosure in PRs | 🟡 | Template has % AI-generated, tools, human review, security check. Drafts are in `docs/prs/`; the author fills in % and their own review. |

## 3. Testing and TDD (30)

| Item | Status | Evidence / next step |
| --- | --- | --- |
| T3.1 RED→GREEN→REFACTOR × 3 | ✅ local | Locally verified ≥3:#2,#3,#10,#11 and#12–#15 retain RED/GREEN/REFACTOR commits; delivery report lists new hashes. |
| T3.2 Failing tests committed first | ✅ | `69bb0ef`, `1fb251f`, with failing output in `01-red.txt`. |
| T3.3 Unit + integration | ✅ | Pure validators, services, route handlers with real `Request`s, proxy tests. |
| T3.4 Playwright E2E | ✅ local | 19 combined E2E pass with default parallel workers; historical flakiness remains a risk. |
| T3.5 ≥ 70 % coverage | ✅ | 92.32% combined lines;#16 gate enforced locally,≥70% all metrics. Remote Actions unverified. |
| T3.6 Meaningful edge cases | ✅ | Isolation, prompt injection, confirmed-gap refusal, size limits, failed-save recovery. |

## 4. CI/CD and Production (35): mostly B (#16)

| Item | Status | Notes |
| --- | --- | --- |
| Lint + Prettier, typecheck, tests, E2E in Actions | 🟡 B | Workflow `ci.yml` written on local branch `p3/16-ci-cd`; each command passes locally (`evidence/p3/ci/`). **Not yet run on GitHub Actions** (nothing pushed). Prettier checks changed files only until a later `style:` commit. |
| Dependency/security scanning | 🟡 B | `audit` and `dependency-review` jobs written; local `npm audit` shows 0 vulnerabilities. **Not run on GitHub.** |
| AI PR review in CI | 🟡 B | `ai-review.yml` written and **disabled by default** (needs an approved API key and budget). Never run. |
| Vercel preview + prod deploy | 🔒 | Needs accounts (#5, A with B). |
| S4.1 Pre-commit secrets detection | 🟡 | Claude Code hooks block `.env*` writes and secret-looking commits. `.githooks/pre-commit` + `scripts/scan-secrets.mjs` verified locally with negative tests; gitleaks in CI **not run yet**. |
| S4.2 `npm audit` | 🟡 B | Job written; local run found 0 vulnerabilities. **Not run on GitHub.** |
| S4.3 SAST / security sub-agent | 🟡 B | CodeQL workflow written, **not run on GitHub**. Security sub-agent is #17 (not built). |
| S4.4 Security criteria in DoD | ✅ | `docs/security.md` SA1–SA8, `conventions.md` DoD. |
| S4.5 OWASP in `CLAUDE.md` | ✅ | `security.md` (imported) maps OWASP Top 10. |

## 5. Pair Process (25)

| Item | Status | Notes |
| --- | --- | --- |
| P5.1 Two sprints with planning + retro | 🟡 | `docs/sprints/sprint-1/`, `sprint-2/` templates. Both partners must fill them in. |
| P5.2 GitHub Issues with ACs | 🟡 | Local specs in `docs/issue-plan.md` (local numbers). No GitHub Issues created yet. |
| P5.3 Branch per issue | ✅ local | A and B issue branches; actual base/head mapping in delivery report. |
| P5.4 Authentic PR reviews | ⬜ | Needs Partner B as a human reviewer. None exist yet. |
| P5.5 ≥ 3 standups/sprint/partner | ⬜ | Each partner writes their own. None are fabricated. |
| P5.6 C.L.E.A.R. + AI disclosure | 🟡 | Definition and template ready; needs real PR reviews by both partners. |
| P5.7 Balanced contributions | ⬜ | Depends on B's work. Partner B participation is not yet verified. |

## 6. Documentation and Demo (15)

| Item | Status | Notes |
| --- | --- | --- |
| D6.1 README | 🟡 | Updated through `p3/8-release-readiness`. Finalize after deployment. |
| D6.2 Mermaid diagram | ✅ | `docs/architecture.md`. |
| D6.3 Blog post (pair) | ⬜ | Both. |
| D6.4 Demo video | 🟡 | Preliminary outline: `docs/demo-outline.md` (A's segments drafted; B adds theirs). Recording: both. |
| D6.5 Individual reflections | ⬜ | Each partner, their own. |
| D6.6 Showcase submission | ⬜ | After deployment. |

## Human verification items

| Item | Status |
| --- | --- |
| H1 Slack `#projects` approval (professor approval) | **Open, not claimed.** Needs a screenshot or link from the user. |
| H2 Canvas deadline | Unconfirmed (exact time open). Working deadline is Tue 2026-12-15 evening PT. |
| H3 Q1 / Q2 answered | Q2 resolved 2026-12-12 (course slides). **Q1 open** (professor). |

## Security review items (open)

Partner A's security review: `docs/security-review.md` (2026-12-13; not a human review).


- Resume prompt-injection limitation: needs a review before the real AI provider is enabled (`security.md`, `production-setup.md` §5).
- Hooks are accident guards (PR 1 review). Whether they should protect their own config is the user's decision.

## Partner B Codex recovery — 2026-12-13

Issue #12 recovered from Claude Code's existing RED commit and uncommitted GREEN work. OpenAI Codex independently rechecked it, committed GREEN, and addressed a separate Codex review. This is not Claude Code skill usage. See `docs/prs/pr-12-gap-analysis.md` and `evidence/p3/tdd/issue-12-gap-analysis/`. Existing Claude evidence preserved. Human review, live services and remote workflows remain unverified. Initial parallel E2E sign-in failures are preserved; serial E2E passes all 16 tests.

Issue #13 locally verified: 445 tests, 92.14% lines, 17 serial E2E; draft and review evidence in `docs/prs/pr-13-portfolio.md`. Human review and live Supabase remain open.

Issue #14 locally verified:459 tests,92.19% lines,18 serial E2E; see `docs/prs/pr-14-planner.md`. Human/live SQL review remains open.

Issue #15 locally verified:475 tests,92.21% lines,19 serial E2E. See `docs/prs/pr-15-applications.md`; human/live SQL remain open.

## Latest combined local validation

`p3/b-delivery-audit` combines all B branches without modifying main.508 tests,92.32%lines,19 parallel E2E,strictlint,typecheck,format,build,audit0,secret scan/hooks pass. Original feature heads do not contain sibling CI or integration formatting. See delivery report for conflicts,scope,all200rubric points and remaining human/remote work. Earlier per-feature snapshots below/above remain historical evidence.

## A/B publication and integration

All eight B feature branches are published with Issues #8–#15 and draft PRs #16–#23. A Interview/Experience/Release work is now imported into a local candidate. The user explicitly approved the existing Interview contract refinement for local integration; no human PR approval or merge to main is implied. See `docs/ab-integration-report.md` for current validation and CI results.

Latest A/B candidate:647tests,94.47%lines,22parallelE2E pass locally. CI/CD PR#22 remotely passed quality/tests/E2E/build/audit/secrets and CodeQL, but Dependency Review is unsupported and the overall required check failed. See `docs/ab-integration-report.md`. No human review, deployed success or AI percentage inferred.
