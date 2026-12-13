# P3 Checklist

Status of each rubric item in [`p3-rubric.md`](p3-rubric.md). Updated
2026-12-13 (after T6, T7 and T8 on the local Partner A stack, top branch `p3/8-release-readiness`).
**P3 is not finished.** Items stay open until verified with evidence.

Key: ✅ done with evidence · 🟡 partly done · ⬜ not started · 🔒 blocked
(credentials or approval) · **B** = Partner B's responsibility.
"Local" means committed on a local branch and not yet pushed, reviewed by a
human, or merged.

## 1. Application Quality (40)

| Item | Status | Evidence / next step |
| --- | --- | --- |
| A1.1 Real problem | 🟡 | Built by A (local):<br>- evidence-based Career Profile<br>- AI resume import with human approval<br>- Adaptive Interview (proposals the user confirms)<br>- Experience & Projects<br>Job Center, Gap Analysis v2, Portfolio, Planner and Tracker are B's (#10–#15). |
| A1.2 Roles or feature areas | 🟡 | Distinct feature areas (A: profile, import, interview; B: jobs, gap, portfolio, planner, tracker). **Q1 open** with the professor. |
| A1.3 Portfolio quality | 🟡 | Accessible UI, validated APIs, 356 tests + 11 E2E (`evidence/p3/tdd/T8/05-validation.txt`). Visual polish is minimal. |
| A1.4 Public deployment | 🔒 | **Required, open.** Needs Supabase and Vercel accounts (#5). Steps: [`production-setup.md`](production-setup.md). |
| A1.5 Next.js + DB + auth + Vercel | 🟡 | Written:<br>- Next.js 16 full stack<br>- Supabase auth/DB code, including the email-confirmation route `/auth/confirm`<br>- migrations `0001`/`0002`<br>- three RLS isolation scripts<br>**Unverified** against a real project. Production auth and isolation stay open until `production-setup.md` §1–§3 is run (manual steps in §6). Vercel is not linked. |

## 2. Claude Code Mastery (55)

| Item | Status | Evidence / next step |
| --- | --- | --- |
| C2.1 Modular `CLAUDE.md` | ✅ | `CLAUDE.md` `@imports` five `docs/` modules (commit `9c7b0cf`). |
| C2.2 Auto-memory use | ✅ | `evidence/p3/memory/`:<br>- `01-…`: memories written at kickoff<br>- `02-recall-2026-12-13.md`: a later session (`7015c6de…`) loaded and read them and acted on them, and added its own<br>- `03-…`: the snapshot<br>Optional extra check that only the user can run: ask a fresh session a probing question. |
| C2.3 `CLAUDE.md` evolution | ✅ | `git log -p CLAUDE.md` shows the homework version, then the P3 rewrite. |
| C2.4 Architecture/conventions/testing for Claude | ✅ | `docs/architecture.md`, `conventions.md`, `testing.md`, `security.md`, `claude-workflow.md`. |
| C2.5 Two custom skills | 🟡 | `/implement-feature` (V3). Second skill (`/review-pr`) is **B** (#17). |
| C2.6 Both partners use skills | 🟡 | A: ✅ `/implement-feature T6` run 2026-12-13 (`evidence/p3/skills/T6/`: report, transcript). B: their own skill run is still to come. |
| C2.7 Skill iterated from real use | ✅ | V1→V2→V3 with observation tables in `docs/skill-iteration.md`. Archived versions are in `docs/skill-versions/`. |
| C2.8 ≥ 2 hooks | ✅ | `.claude/settings.json`: `protect-files`, `guard-bash`, `lint-changed`. |
| C2.9 Pre/PostToolUse hook | ✅ | All three. Live firings are in `evidence/p3/hooks/03-…`. |
| C2.10 Quality hook | ✅ | `lint-changed.mjs` (PostToolUse ESLint, exit 2). |
| C2.11 MCP via `.mcp.json` | ✅ | Playwright MCP. P3 check: `evidence/p3/mcp-checks/`. |
| C2.12 Custom agent / SDK feature with usage | 🟡 | A used general-purpose sub-agents as independent reviewers (`evidence/p3/reviews/`). Custom agent definitions in `.claude/agents/` are **B** (#17). |
| C2.13 Worktree parallel dev (≥ 2 features) | ✅ (A) | Worktrees `resume-import` (#3), `adaptive-interview` (#4), `experiences-projects` (#6) and `release-readiness` (#8), with commands in `evidence/p3/worktrees/log.md`. They were stacked and worked on one after another in one session; there are no runs of two sessions at once. |
| C2.14 ≥ 2 PRs with writer/reviewer workflow | 🟡 | WRITE/REVIEW/REVISE done for PRs 1–3, 5, 6 and 7 (AI reviews in `evidence/p3/reviews/`: #2, #3, T6, T7, T8). PRs are not opened yet. HUMAN REVIEW (Partner B) is open. |
| C2.15 C.L.E.A.R. in PR comments | 🟡 | Q2 resolved (Context, Logic, Evidence, Architecture, Risk) from course lecture 11. Added to `conventions.md` and the PR template. First C.L.E.A.R. AI review: `pr-1-clear-review.md`. **Open:** C.L.E.A.R. comments on GitHub PRs. |
| C2.16 AI disclosure in PRs | 🟡 | Template has % AI-generated, tools, human review, security check. Drafts are in `docs/prs/`; the author fills in % and their own review. |

## 3. Testing and TDD (30)

| Item | Status | Evidence / next step |
| --- | --- | --- |
| T3.1 RED→GREEN→REFACTOR × 3 | ✅ (A) | Full RED → GREEN → REFACTOR for #2, #3 and #4 (T6). #6 and #8 have RED → GREEN plus review fixes, and their refactor step is honestly marked as tests-only or none. Hashes are in `evidence/p3/README.md`. A Partner B TDD feature is still expected (`testing.md`). |
| T3.2 Failing tests committed first | ✅ | `69bb0ef`, `1fb251f`, `d3b8075`, `30ee12d`, `dacae98`, each with failing output in `01-red.txt`. |
| T3.3 Unit + integration | ✅ | Pure validators, services, route handlers with real `Request`s, proxy tests. |
| T3.4 Playwright E2E | ✅ | 11 E2E tests: auth, two-user isolation, profile, gap analysis, resume import, interview, experience & projects. |
| T3.5 ≥ 70 % coverage | ✅ | 93.35 % lines / 91.27 % statements at `0bd1612` (`evidence/p3/tdd/T8/05-validation.txt`). The CI gate is **B** (#16). |
| T3.6 Meaningful edge cases | ✅ | Isolation, prompt injection, confirmed-gap refusal, size limits, failed-save recovery. |

## 4. CI/CD and Production (35): mostly B (#16)

| Item | Status | Notes |
| --- | --- | --- |
| Lint + Prettier, typecheck, tests, E2E in Actions | ⬜ B | **Open**: no workflow files exist. Scripts exist locally; Prettier is not configured yet (decide in #16). |
| Dependency/security scanning | ⬜ B | |
| AI PR review in CI | ⬜ B | |
| Vercel preview + prod deploy | 🔒 | Needs accounts (#5, A with B). |
| S4.1 Pre-commit secrets detection | 🟡 | Claude Code hooks block `.env*` writes and secret-looking commits. A git/CI scanner is **B**. |
| S4.2 `npm audit` | ⬜ B | |
| S4.3 SAST / security sub-agent | ⬜ B | |
| S4.4 Security criteria in DoD | ✅ | `docs/security.md` SA1–SA8, `conventions.md` DoD. |
| S4.5 OWASP in `CLAUDE.md` | ✅ | `security.md` (imported) maps OWASP Top 10. |

## 5. Pair Process (25)

| Item | Status | Notes |
| --- | --- | --- |
| P5.1 Two sprints with planning + retro | 🟡 | `docs/sprints/sprint-1/`, `sprint-2/` templates. Both partners must fill them in. |
| P5.2 GitHub Issues with ACs | 🟡 | Local specs in `docs/issue-plan.md` (local numbers). No GitHub Issues created yet. |
| P5.3 Branch per issue | ✅ (A) | `p3/1`…`p3/4`, `p3/6`, `p3/7`, `p3/8`. |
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
