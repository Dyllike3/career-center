> **Security correction (2026-12-14):** CodeQL analysis completed successfully, but the separate [CodeQL security check 151541399257](https://github.com/Dyllike3/career-center/runs/151541399257) failed with a high-severity `js/incomplete-sanitization` finding in `e2e/helpers.ts`. PR #24 is **not security-green**. The finding must be fixed and the separate security check rerun successfully; workflow success alone is insufficient. Historical success snapshots below describe workflow execution, not absence of security alerts.

# Career Center

An evidence-based career planning tool. Career Center helps you record what you
can do, what backs it up, and how that compares to a target role — without
assuming that a resume (or the lack of a line on it) tells the whole story.

> Core principle: **missing evidence does not imply missing ability.**

It began as a single-person homework project (*Project 3 — Custom Skill and MCP
Integration*) and is now the **P3 production project, built by two partners**.
The A/B integration is published in [draft PR #24](https://github.com/Dyllike3/career-center/pull/24). CI and CodeQL passed at `7caa918`; live production verification and reciprocal human review remain open. Status per rubric item: [docs/p3-checklist.md](docs/p3-checklist.md).

## Status (P3)

| Area | State |
| --- | --- |
| Auth, user isolation, server-persisted profile | Built and tested with the in-memory backend; Supabase + RLS code written, **not yet run against a real project** |
| AI Resume Import (`/resume-import`) | Built and tested with a deterministic fake LLM; the real Anthropic provider awaits dependency approval |
| Career Profile (`/profile`) | Built (homework T1, now saved on the server per user) |
| Gap Analysis (`/gap-analysis`) | Saved-job production analysis plus preserved manual quick check; locally verified |
| Adaptive Interview | Built with deterministic pending proposals; integrated local and remote tests passed; live backend verification pending |
| Experiences & Projects (`/experience`) | Built; Portfolio reads this same session-owned project source |
| Job Center, Portfolio, Planner, Applications | Built with memory and mocked Supabase backends; live database verification pending |
| CI/CD | PR #22/#24 CI, Dependency Review, audit, Gitleaks, coverage, E2E, build and CodeQL passed; AI review skipped; deployment unverified |
| Deployment | Not deployed yet (needs Supabase + Vercel accounts) |
| Tests | 647 local combined tests, 94.47% lines, 22 parallel E2E; integrated remote jobs passed (see evidence index) |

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

- Supabase, RLS, and the Anthropic provider have not yet been exercised against
  real services; deployment is pending.
- Profile saves are last-write-wins (no optimistic locking yet).
- Resume import takes plain text only (no PDF/DOCX).
- Gap Analysis uses exact, case-insensitive name matching ("JS" and
  "JavaScript" differ). Saved-job analysis is computed on demand; the manual quick check is historical functionality.

Current publication and A/B validation: [A/B integration report](docs/ab-integration-report.md). Eight B feature draft PRs #16–#23 and integration draft #24 are published. Partner B manually submitted C.L.E.A.R. comments and current-head approvals on A PRs #1–#7; Partner A review of B #16–#24 remains pending. [Verified results](evidence/p3/submission-readiness/README.md).

Submission drafts: [demo](docs/demo-outline.md), [paired technical blog](docs/technical-blog-draft.md), [showcase template](docs/showcase-submission-template.md), [factual retrospective](docs/retrospective-evidence-summary.md). Drafts are not published deliverables or individual reflections.

Security remediation: [exact CodeQL finding, RED/GREEN and full local validation](evidence/p3/security-codeql/README.md). Current local fix: 653 tests, 22 E2E; published PR security check remains failed until the new head is pushed and remotely cleared.
