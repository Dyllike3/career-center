# P3 Checklist

Status of each rubric item in [`p3-rubric.md`](p3-rubric.md). Updated
2026-12-12 at the end of Partner A's solo stage. **P3 is not finished.**

Key: ✅ done with evidence · 🟡 partly done · ⬜ not started · 🔒 blocked
(credentials or approval) · **B** = Partner B's responsibility.
"Local" means committed on a local branch and not yet pushed, reviewed by a
human, or merged.

## 1. Application Quality (40)

| Item | Status | Evidence / next step |
| --- | --- | --- |
| A1.1 Real problem | 🟡 | Evidence-based career profile, AI resume import with human approval. Job Center, Gap Analysis v2, Planner, and Tracker are B's (#10–#15). |
| A1.2 Roles or feature areas | 🟡 | Distinct feature areas (A: profile, import, interview; B: jobs, gap, portfolio, planner, tracker). **Q1 open** with the professor. |
| A1.3 Portfolio quality | 🟡 | Accessible UI, validated APIs, 222 tests. Visual polish is not done. |
| A1.4 Public deployment | 🔒 | Needs Supabase and Vercel accounts (#5); steps are in `partner-b-handoff.md` §8. |
| A1.5 Next.js + DB + auth + Vercel | 🟡 | Next.js 16 full stack, Supabase auth/DB code, and an RLS migration are written. **Unverified** against a real project. Vercel is not linked. |

## 2. Claude Code Mastery (55)

| Item | Status | Evidence / next step |
| --- | --- | --- |
| C2.1 Modular `CLAUDE.md` | ✅ | `CLAUDE.md` `@imports` five `docs/` modules (commit `9c7b0cf`). |
| C2.2 Auto-memory use | 🟡 | `evidence/p3/memory/01-…` shows memories written during work. **Still to do:** capture a new session recalling them. |
| C2.3 `CLAUDE.md` evolution | ✅ | `git log -p CLAUDE.md` shows the homework version, then the P3 rewrite. |
| C2.4 Architecture/conventions/testing for Claude | ✅ | `docs/architecture.md`, `conventions.md`, `testing.md`, `security.md`, `claude-workflow.md`. |
| C2.5 Two custom skills | 🟡 | `/implement-feature` (V3). Second skill (`/review-pr`) is **B** (#17). |
| C2.6 Both partners use skills | ⬜ | A: run `/implement-feature T6` (checkpoint, needs the user to type it). B: their own skill run. |
| C2.7 Skill iterated from real use | ✅ | V1→V2→V3 with observation tables in `docs/skill-iteration.md`. Archived versions are in `docs/skill-versions/`. |
| C2.8 ≥ 2 hooks | ✅ | `.claude/settings.json`: `protect-files`, `guard-bash`, `lint-changed`. |
| C2.9 Pre/PostToolUse hook | ✅ | All three. Live firings are in `evidence/p3/hooks/03-…`. |
| C2.10 Quality hook | ✅ | `lint-changed.mjs` (PostToolUse ESLint, exit 2). |
| C2.11 MCP via `.mcp.json` | ✅ | Playwright MCP. P3 check: `evidence/p3/mcp-checks/`. |
| C2.12 Custom agent / SDK feature with usage | 🟡 | A used general-purpose sub-agents as independent reviewers (`evidence/p3/reviews/`). Custom agent definitions in `.claude/agents/` are **B** (#17). |
| C2.13 Worktree parallel dev (≥ 2 features) | 🟡 | Worktrees for #3 and #4 exist (`evidence/p3/worktrees/log.md`). #3 is done; #4 awaits its own session. |
| C2.14 ≥ 2 PRs with writer/reviewer workflow | 🟡 | AI reviews for #2 and #3 are ready to paste. PRs are not opened yet (need approval to push). |
| C2.15 C.L.E.A.R. in PR comments | 🔒 | **Q2:** the course definition must be pasted into `conventions.md`. |
| C2.16 AI disclosure in PRs | 🟡 | Template field exists (`.github/pull_request_template.md`). Fill it in when opening PRs. |

## 3. Testing and TDD (30)

| Item | Status | Evidence / next step |
| --- | --- | --- |
| T3.1 RED→GREEN→REFACTOR × 3 | 🟡 | 2 of 3: #2 and #3 (hashes in `evidence/p3/README.md`). Third: #4 (T6) via the skill, and/or a B feature. |
| T3.2 Failing tests committed first | ✅ | `69bb0ef`, `1fb251f`, with failing output in `01-red.txt`. |
| T3.3 Unit + integration | ✅ | Pure validators, services, route handlers with real `Request`s, proxy tests. |
| T3.4 Playwright E2E | ✅ | 9 E2E specs (auth, two-user isolation, profile, gap analysis, resume import). |
| T3.5 ≥ 70 % coverage | ✅ | 87.2 % lines (`04-after-review-fixes.txt` for #3). The CI gate is **B** (#16). |
| T3.6 Meaningful edge cases | ✅ | Isolation, prompt injection, confirmed-gap refusal, size limits, failed-save recovery. |

## 4. CI/CD and Production (35): mostly B (#16)

| Item | Status | Notes |
| --- | --- | --- |
| Lint + Prettier, typecheck, tests, E2E in Actions | ⬜ B | Scripts exist locally. Prettier is not configured yet (decide in #16). |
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
| P5.2 GitHub Issues with ACs | 🟡 | Local specs in `docs/issue-plan.md`. Publishing needs approval. |
| P5.3 Branch per issue | ✅ (A) | `p3/1`…`p3/4`, `p3/7`. |
| P5.4 Authentic PR reviews | ⬜ | Needs Partner B as a human reviewer. |
| P5.5 ≥ 3 standups/sprint/partner | ⬜ | Each partner writes their own. None are fabricated. |
| P5.6 C.L.E.A.R. + AI disclosure | 🔒 | Q2. |
| P5.7 Balanced contributions | ⬜ | Depends on B's work. |

## 6. Documentation and Demo (15)

| Item | Status | Notes |
| --- | --- | --- |
| D6.1 README | 🟡 | Updated for P3 on `p3/7-partner-b-handoff`. Finalize after deployment. |
| D6.2 Mermaid diagram | ✅ | `docs/architecture.md`. |
| D6.3 Blog post (pair) | ⬜ | Both. |
| D6.4 Demo video | ⬜ | Both. |
| D6.5 Individual reflections | ⬜ | Each partner, their own. |
| D6.6 Showcase submission | ⬜ | After deployment. |

## Human verification items

| Item | Status |
| --- | --- |
| H1 Slack `#projects` approval | **Not claimed.** Needs a screenshot or link from the user. |
| H2 Canvas deadline | Unconfirmed. Working deadline is Tue 2026-12-15 evening PT. |
| H3 Q1 / Q2 answered | Open. |
