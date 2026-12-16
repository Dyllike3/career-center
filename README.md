# Career Center

> **Latest verified status (Dec 14, 2026 PT):** OpenAI demo release: `9475c2f`, [PR #32](https://github.com/Dyllike3/career-center/pull/32), [main CI](https://github.com/Dyllike3/career-center/actions/runs/49470260911), [CodeQL](https://github.com/Dyllike3/career-center/actions/runs/49470260907). Production alias verified READY on deployment `dpl_ED6a6fWxKnLXG8WDgi3UJYp93dxk`. 749 tests and 30 Playwright E2E passed; 94.91% lines, 92.89% statements. The real OpenAI provider is explicitly enabled with a shared lifetime limit of 30 attempts and 8 per account. Read-only quota audit showed zero reservations. Update (same day, later): real authenticated extraction was observed in production by Claude Code through Playwright MCP. 2 of 4 authorized attempts were used, both returned 200, and proposals were saved only after explicit selection ([final QA](evidence/p3/final-qa/README.md)). The single-account integrated browser matrix passed with one medium defect (QA-1: real-AI requirement names do not match profile skills in saved-job Gap Analysis). The owner reports Site URL corrected and successful public access/login. Fresh signup email and two-account browser isolation remain pending: no second confirmed test account was available.

[Final execution handoff](docs/final-execution-handoff.md).

An evidence-based career planning tool. Career Center helps you record what you
can do, what backs it up, and how that compares to a target role — without
assuming that a resume (or the lack of a line on it) tells the whole story.

> Core principle: **missing evidence does not imply missing ability.**

It began as a single-person homework project (*Project 3 — Custom Skill and MCP
Integration*) and is now the **P3 production project, built by two partners**.
The A/B integration and QA revisions are merged in [release PR #26](https://github.com/Dyllike3/career-center/pull/26).
**Production:** [Career Center](https://career-center-xi.vercel.app) (Vercel READY at `9475c2f`).
See the [production release record](evidence/p3/deploy/production-release-2026-12-14.md) and [current rubric checklist](docs/p3-checklist.md).

## Status (P3)

| Area | State |
| --- | --- |
| Auth and per-user profile | Supabase Auth verified in A-only staging; live SQL isolation passed; fresh production signup/email and two-user browser flows pending |
| AI Resume Import and JD extraction | OpenAI Responses provider enabled in Production (explicit `LLM_PROVIDER=openai`, server-only key, 30 global/8 per-account lifetime attempts). Real signed-in resume and JD extraction observed 2026-12-14 ([final QA](evidence/p3/final-qa/README.md)); real requirement names do not yet match profile skills (QA-1) |
| Career Profile, Adaptive Interview, Experiences & Projects | Implemented; A-only live QA and integrated regression evidence recorded |
| Gap Analysis, Job Center, Portfolio, Planner, Applications | Integrated; signed-in production browser matrix passed for one account (persistence, validation, reload, 375 px). Two-account browser isolation pending |
| Database | Nine migrations in the repo. The first eight were verified live (11 RLS tables/44 policies, eight isolation groups, client-grant regression); the ninth (`ai_demo_quota`) has a reported live fixture check ([provider doc](docs/openai-demo-provider.md)) not observed by Claude |
| CI/CD | Both release-candidate required CI summaries and CodeQL security check passed; main CI/CodeQL passed; paid AI PR review skipped |
| Deployment | Main-triggered Vercel production READY; 20 application-session-free HTTP checks passed via authenticated Vercel connector; independent public browser check remains |
| Tests | 749 tests, 30 Playwright E2E, 94.91% lines / 92.89% statements on latest main CI |
| Peer review | B approved A #1–#7; nine A-directed AI-assisted C.L.E.A.R. COMMENT reviews published on B #16–#24; genuine remaining personal sign-offs separate |

Architecture (with Mermaid diagram): [docs/architecture.md](docs/architecture.md).
Security model: [docs/security.md](docs/security.md). Evidence index:
[evidence/p3/README.md](evidence/p3/README.md).

## Using the app

1. **Sign in** (`/login`). Locally (memory backend) any email and an 8+
   character password create a dev session; in production Supabase Auth is used.
2. **Career Profile** (`/profile`): add skills and set each one's status:
   *Demonstrated* (needs at least one evidence item), *Self-reported*,
   *Confirmed gap* (only when you say so), or *Unknown*. Attach evidence (text
   plus an optional link). Removing a skill's last evidence item turns
   Demonstrated into Self-reported, never into a gap.
3. **Resume Import** (`/resume-import`): paste resume text or load a `.txt`/`.md`
   file. The AI proposes skills; *Demonstrated* is proposed only with a quote
   copied word for word from your resume. Review, edit, untick, then add only
   what you choose. Existing skills are never overwritten; nothing is saved
   until you confirm.
4. **Gap Analysis** (`/gap-analysis`): analyze a saved job against the current profile, with four evidence statuses and clarification prompts. A missing skill remains **Unknown**. A separate manual quick check is retained.

5. **Job Center** (`/jobs`): save target jobs, request proposed requirements, and explicitly select which requirements to save.
6. **Portfolio** (`/portfolio`): generate grounded suggestions from a saved job and confirm selected recommendations. Unknown skills prompt clarification; only confirmed gaps prompt practice work.
7. **Planner** (`/planner`): select saved recommendations, hours/week and weeks. Plans retain all effort, reject excess capacity and persist task progress.
8. **Applications** (`/applications`): add/edit applications, stages, dates and notes; optionally link an owned target job and filter by stage.

Profiles and new feature data are stored server-side per user. Saved-job analysis is computed on demand. Only the preserved manual quick check uses localStorage for its target role.

The combined local delivery, branch mapping, evidence and remaining human/production work are documented in [Partner B delivery report](docs/partner-b-delivery-report.md). Claude Code implemented earlier work; OpenAI Codex took over after the reported usage limit. Codex execution is not Claude Code skill usage.

## Requirements

- Node.js 20+ (developed on Node 24)
- npm
- Google Chrome (used by the Playwright MCP server); Playwright's Chromium for e2e tests
- Claude Code (for the skill and MCP parts)

## Getting started

```bash
npm ci
npx playwright install chromium   # browser for e2e tests
npx next typegen                  # generate route types (needed once before typecheck on a fresh clone)
cp .env.example .env.local       # leave empty locally: memory backend + fake LLM
npm run dev                       # http://localhost:3000
```

Environment variable names and production setup steps (Supabase, Vercel) are in
[docs/production-setup.md](docs/production-setup.md). Never commit
real values.

On a fresh clone, `npm run typecheck` fails with
`Cannot find name 'LayoutProps'` until Next.js has generated its route types.
`npx next typegen` (or any `npm run dev` / `npm run build`) creates them; see
the bundled Next.js docs, `next typegen`. Verified on a clean clone on
2026-12-06: after `npm ci` and `npx next typegen`, typecheck, lint, 74 unit
tests, 4 e2e tests and `node scripts/mcp-handshake.mjs` all pass.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit/integration/component tests |
| `npm run test:coverage` | Same, with a v8 coverage report |
| `node .claude/hooks/test-hooks.mjs` | Self-test the Claude Code hooks |
| `npm run test:e2e` | Playwright e2e tests (auto-starts a dev server on port 3100) |
| `node scripts/mcp-handshake.mjs` | Check the Playwright MCP server starts and lists its tools |
| `node scripts/render-transcript.mjs …` | Render a Claude Code session log (JSONL) to Markdown evidence, with redaction |

## Claude Code integration

- **Project memory:** [`CLAUDE.md`](CLAUDE.md) imports the architecture,
  conventions, testing, security, and workflow modules from `docs/`.
- **Hooks:** [`.claude/settings.json`](.claude/settings.json): file protection
  and git guard (PreToolUse), ESLint on every edit (PostToolUse). See
  [docs/claude-workflow.md](docs/claude-workflow.md).
- **Custom skill:** [`.claude/skills/implement-feature/SKILL.md`](.claude/skills/implement-feature/SKILL.md)
  (V3 for P3; the homework demo below used V2). In Claude Code, type `/implement-feature <task-id>`, e.g.
  `/implement-feature T2`. It only runs when you type it
  (`disable-model-invocation: true`). Version history and the evidence-based
  V1 → V2 changes: [docs/skill-iteration.md](docs/skill-iteration.md).
- **MCP:** Playwright MCP, project-scoped in [`.mcp.json`](.mcp.json). Setup,
  verification and troubleshooting: [docs/mcp-setup.md](docs/mcp-setup.md).

### Demonstration

1. `npm install`, then `node scripts/mcp-handshake.mjs` (expect 25 tools).
2. Start `claude` in the repo root and approve the `playwright` server: move
   to **"Use this MCP server"**, because the highlighted default declines it.
   On Windows, if PowerShell says `claude` is not recognized, run
   `& "$env:USERPROFILE\.local\bin\claude.exe"`. Check with `/mcp` or
   `claude mcp list` (expect `playwright … ✔ Connected`).
3. `npm run dev`, then ask Claude to walk the flow with the Playwright MCP
   tools. The exact prompt and expected results are under "Reproduce the
   demo" in [docs/mcp-setup.md](docs/mcp-setup.md).
4. Compare with the recorded run: [evidence/mcp/](evidence/mcp/README.md).

### Evidence and write-ups

| What | Where |
| --- | --- |
| Assignment status | [docs/assignment-checklist.md](docs/assignment-checklist.md) |
| Skill V1 on T1 (transcript, report, validation) | [evidence/skill-v1/](evidence/skill-v1/README.md) |
| Skill V2 on T2 (transcript, report, validation) | [evidence/skill-v2/](evidence/skill-v2/README.md) |
| Playwright MCP demo (tool calls, screenshots) | [evidence/mcp/](evidence/mcp/README.md) |
| Retrospective | [docs/retrospective.md](docs/retrospective.md) |

## Project layout

```
src/app/            Next.js routes (App Router) and route handlers (src/app/api)
src/proxy.ts        Session refresh + route guard
src/lib/            Pure domain logic and validators (profile, gap analysis, resume import, contracts)
src/server/         Server-only: auth, repositories (memory/supabase), LLM client, services, HTTP helpers
supabase/           SQL migrations and RLS tests
e2e/                Playwright e2e tests
docs/               Architecture, contracts, plans, sprints, task specs
evidence/           Real execution evidence (homework + evidence/p3)
.claude/            Skills, hooks, shared settings
```

## Limitations

- Production uses real Supabase, not the memory backend. New signup email configuration and two-user authenticated live QA remain to verify. Preview protection is retained.
- The OpenAI demo provider is explicitly selected and quota-limited (no refund on failures). Live extraction works, but real requirement names are phrases that do not match profile skill names (QA-1, Partner B). The Anthropic stub stays disabled; the Claude AI PR-review workflow is skipped in GitHub Actions, and only a local `claude -p` run exists ([evidence](evidence/p3/claude-p/README.md)). See [provider setup and limits](docs/openai-demo-provider.md).
- Profile saves are last-write-wins; skill rename and project-link update are not atomic. The manual quick-check role is scoped per account in browser storage, not synchronized between devices.
- Resume Import takes plain text only (no PDF/DOCX); skill matching is exact and case-insensitive. Missing skills stay Unknown, not inferred gaps.
- Historical Windows symlink errors, E2E timing issues, and CodeQL/CI failures remain in the evidence. The CodeQL finding was fixed and the separate candidate security check passed.

## Submission materials

- [Production release and actual verification](evidence/p3/deploy/production-release-2026-12-14.md)
- [Rubric audit](docs/p3-checklist.md) · [Final submission handoff](docs/final-submission-handoff.md)
- [Paired technical blog — editorial draft](docs/technical-blog-draft.md)
- [9-minute recording script](docs/demo-recording-script.md) · [Showcase template](docs/showcase-submission-template.md)
- [Sprint 1 retrospective draft](docs/sprints/sprint-1/retrospective.md) · [Sprint 2 retrospective draft](docs/sprints/sprint-2/retrospective.md)

The recording, paired author confirmation/publication, authentic standups, individual reflections, remaining personal review and course-form submissions are not claimed complete. See the handoff.
