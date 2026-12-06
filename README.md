# Career Center

An evidence-based career planning tool. Career Center helps you record what you
can do, what backs it up, and how that compares to a target role — without
assuming that a resume (or the lack of a line on it) tells the whole story.

> Core principle: **missing evidence does not imply missing ability.**

This repository is also the submission for the AI Coding course *Project 3 —
Custom Skill and MCP Integration*. See
[docs/assignment-checklist.md](docs/assignment-checklist.md) for status.

## Status

| Area | State |
| --- | --- |
| App foundation (Next.js 16, tests) | Done |
| T1 — Career Profile & skills | Done ([spec](docs/tasks/T1-career-profile.md), built with Skill V1) |
| T2 — Gap Analysis | Done ([spec](docs/tasks/T2-gap-analysis.md), built with Skill V2) |
| `/implement-feature` skill | V2 live; V1 and V2 archived in [docs/skill-versions/](docs/skill-versions/) |
| Playwright MCP | Configured in `.mcp.json`; end-to-end demo recorded in [evidence/mcp/](evidence/mcp/README.md) |

## Using the app

1. **Career Profile** (`/profile`): add skills and set each one's status:
   *Demonstrated* (needs at least one evidence item), *Self-reported*,
   *Confirmed gap* (only when you say so), or *Unknown*. Attach evidence (text
   plus an optional link). Removing a skill's last evidence item turns
   Demonstrated into Self-reported, never into a gap.
2. **Gap Analysis** (`/gap-analysis`): enter a target role and its required
   skills. Each requirement is matched to your profile by name (trimmed,
   case-insensitive) and shown as Demonstrated, Self-reported, Confirmed gap
   or Unknown, with counts and a "Needs clarification" list. A skill missing
   from your profile is **Unknown**, never a gap.

Data stays in your browser's `localStorage`.

## Requirements

- Node.js 20+ (developed on Node 24)
- npm
- Google Chrome (used by the Playwright MCP server); Playwright's Chromium for e2e tests
- Claude Code (for the skill and MCP parts)

## Getting started

```bash
npm install
npx playwright install chromium   # browser for e2e tests
npx next typegen                  # generate route types (needed once before typecheck on a fresh clone)
npm run dev                       # http://localhost:3000
```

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
| `npm test` | Vitest unit/component tests |
| `npm run test:e2e` | Playwright e2e tests (auto-starts a dev server on port 3100) |
| `node scripts/mcp-handshake.mjs` | Check the Playwright MCP server starts and lists its tools |
| `node scripts/render-transcript.mjs …` | Render a Claude Code session log (JSONL) to Markdown evidence, with redaction |

## Claude Code integration

- **Custom skill:** [`.claude/skills/implement-feature/SKILL.md`](.claude/skills/implement-feature/SKILL.md)
  (V2). In Claude Code, type `/implement-feature <task-id>`, e.g.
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
src/app/            Next.js routes (App Router)
src/lib/            Pure domain logic (profile.ts, gapAnalysis.ts)
e2e/                Playwright e2e tests
docs/               Vision, task specs, assignment docs
evidence/           Real execution evidence (skill V1/V2, MCP)
scripts/            Dev utilities
.claude/skills/     Custom Claude Code skills
```

## Limitations

- Data is stored only in the browser's `localStorage` (single device, no sync).
- Analysis is deterministic (exact, case-insensitive name matching); no LLM,
  so "JS" and "JavaScript" are different skills.
- One target role at a time.
