# P3 Rubric — Production Development (200 points)

Source: the requirements list in the Partner A kickoff (2026-12-12). The
original course handout is **not** in this repository; anything below that
paraphrases the handout should be re-checked against Canvas.

Status per requirement is tracked in [`p3-checklist.md`](p3-checklist.md).
This file is the stable rubric; the checklist changes as work lands.

| Category | Points |
| --- | --- |
| Application Quality | 40 |
| Claude Code Mastery | 55 |
| Testing and TDD | 30 |
| CI/CD and Production | 35 |
| Pair Process | 25 |
| Documentation and Demo | 15 |
| **Total** | **200** |

## 1. Application Quality (40)

- A1.1 Production-ready application solving a real problem.
- A1.2 Two or more user roles **or** distinct feature areas.
- A1.3 Portfolio-worthy quality.
- A1.4 Publicly accessible production deployment.
- A1.5 Next.js full-stack architecture, database, authentication, Vercel (or equivalent) deployment.

> **Discrepancy to clarify with the professor (Q1):** the functional
> requirements allow "two or more user roles *or* distinct feature areas", but
> the Excellent band mentions two user roles. Career Center has one user type
> (a job seeker) and several distinct feature areas. We will **not** invent an
> administrator role; we will ask in Slack whether distinct feature areas
> satisfy the Excellent band. Owner: both partners.

## 2. Claude Code Mastery (55)

- C2.1 Comprehensive `CLAUDE.md` using modular `@imports`.
- C2.2 Actual auto-memory usage, with evidence (a repo doc alone is not proof).
- C2.3 `CLAUDE.md` evolution visible in Git history.
- C2.4 Architecture, conventions, and testing strategy documented for Claude.
- C2.5 At least two custom skills.
- C2.6 Evidence of **both** partners using skills.
- C2.7 At least one skill iterated from real usage (target: two, for Excellent).
- C2.8 At least two hooks in `.claude/settings.json`.
- C2.9 At least one PreToolUse or PostToolUse hook.
- C2.10 At least one quality-enforcement hook.
- C2.11 At least one MCP server shared via `.mcp.json`.
- C2.12 At least one custom agent, agent team, or Agent SDK feature, with real usage evidence.
- C2.13 Worktree-based parallel development of at least two features.
- C2.14 At least two PRs showing independent AI writer / reviewer workflows.
- C2.15 C.L.E.A.R. reviews visible in PR comments.
- C2.16 AI disclosure metadata in PRs: estimated AI contribution %, tools used, actual human review.

> **C.L.E.A.R.** (Q2 resolved 2026-12-12): **C**ontext, **L**ogic,
> **E**vidence, **A**rchitecture, **R**isk, with the Writer/Reviewer workflow
> WRITE → REVIEW → REVISE → HUMAN REVIEW. Source: the course's Fall 2026 lecture
> 11 slides. Full definition and checks: [`conventions.md`](conventions.md#clear-reviews).

## 3. Testing and TDD (30)

- T3.1 Genuine RED → GREEN → REFACTOR for at least three features.
- T3.2 Failing tests committed before the implementation.
- T3.3 Unit and integration tests.
- T3.4 At least one Playwright E2E test.
- T3.5 ≥ 70 % coverage (target 80 % where practical).
- T3.6 Meaningful behavior and edge-case tests.

## 4. CI/CD and Production (35)

GitHub Actions pipeline with:

1. ESLint and Prettier
2. TypeScript type checking
3. Unit and integration tests
4. Playwright E2E tests
5. Dependency and security scanning
6. AI PR review (Claude Code Action or `claude -p`)
7. Vercel preview deployment
8. Production deployment on merge to `main`

Security gates (at least four; we target all five):

- S4.1 Pre-commit secrets detection
- S4.2 Dependency scanning with `npm audit`
- S4.3 SAST or a security-focused sub-agent
- S4.4 Security acceptance criteria in the Definition of Done
- S4.5 OWASP Top 10 awareness documented in `CLAUDE.md`

## 5. Pair Process (25)

- P5.1 At least two documented sprints, each with planning and a retrospective.
- P5.2 GitHub Issues with testable acceptance criteria.
- P5.3 Branch-per-issue workflow.
- P5.4 Authentic PR reviews.
- P5.5 At least three async standups per sprint **per partner**.
- P5.6 C.L.E.A.R. reviews and AI disclosure.
- P5.7 Balanced, meaningful contributions.

## 6. Documentation and Demo (15)

- D6.1 Clear README.
- D6.2 Mermaid architecture diagram.
- D6.3 Published technical blog post written as a pair.
- D6.4 5–10 minute demo video showing the app and the Claude Code workflow.
- D6.5 Separate 500-word individual reflections.
- D6.6 Showcase submission: project name, repo, deployed URL, thumbnail, video, blog links.

## Human verification items

- H1 Project approval in the `#projects` Slack channel at least one week
  before the deadline. **Not claimed.** Mark done only with evidence from the
  user (screenshot or message link).
- H2 Exact Canvas deadline (working deadline: Tue 2026-12-15 evening PT).
- H3 Q1 (roles vs feature areas) answered. (Q2, the C.L.E.A.R. definition, was resolved on 2026-12-12 from the course slides.)
