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
| App foundation (Next.js shell, tests) | Done |
| T1 — Career Profile & skills | Not started ([spec](docs/tasks/T1-career-profile.md)) |
| T2 — Gap Analysis | Not started ([spec](docs/tasks/T2-gap-analysis.md)) |
| `/implement-feature` skill | V1 ready |
| Playwright MCP | Configured in `.mcp.json` |

## Requirements

- Node.js 20+ (developed on Node 24)
- npm
- Google Chrome (used by the Playwright MCP server); Playwright's Chromium for e2e tests
- Claude Code (for the skill and MCP parts)

## Getting started

```bash
npm install
npx playwright install chromium   # browser for e2e tests
npm run dev                       # http://localhost:3000
```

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

## Claude Code integration

- **Custom skill:** [`.claude/skills/implement-feature/SKILL.md`](.claude/skills/implement-feature/SKILL.md)
  — run `/implement-feature T1` in Claude Code. Version history:
  [docs/skill-iteration.md](docs/skill-iteration.md).
- **MCP:** Playwright MCP, project-scoped in [`.mcp.json`](.mcp.json). Setup
  and troubleshooting: [docs/mcp-setup.md](docs/mcp-setup.md).

## Project layout

```
src/app/            Next.js routes (App Router)
src/lib/            Pure domain logic (added by T1/T2)
e2e/                Playwright e2e tests
docs/               Vision, task specs, assignment docs
evidence/           Real execution evidence (skill V1/V2, MCP)
scripts/            Dev utilities
.claude/skills/     Custom Claude Code skills
```

## Limitations

- Data is stored only in the browser's `localStorage` (single device, no sync).
- Analysis is deterministic (exact, case-insensitive name matching); no LLM.
