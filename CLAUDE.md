# CLAUDE.md — Career Center

Evidence-based career planning app (AI Coding course, Project 3). Standalone
repo: it must not depend on or modify the user's other projects (PCC, NoteWise,
Idea Inbox).

## Stack

- Next.js 16 (App Router, `src/app/`), React 19, TypeScript (strict)
- Vitest 5 + Testing Library + jsdom for unit/component tests (`src/**/*.test.ts(x)`)
- Playwright for e2e tests (`e2e/`), and Playwright MCP for agent-driven browser checks
- No database, no auth, no paid/LLM APIs. Persistence is browser `localStorage`.

## Commands

| Purpose | Command |
| --- | --- |
| Dev server | `npm run dev` (http://localhost:3000) |
| Typecheck | `npm run typecheck` |
| Lint | `npm run lint` |
| Unit tests | `npm test` |
| E2E tests | `npm run test:e2e` (starts its own dev server on port 3100) |
| Build | `npm run build` |
| MCP smoke check | `node scripts/mcp-handshake.mjs` |

## Conventions

- Domain logic lives in pure, framework-free modules under `src/lib/` and is
  unit-tested directly. Components stay thin.
- Pages that use `localStorage` are client components; read storage in an
  effect (not during render) to avoid hydration mismatches, and tolerate
  corrupt/missing data.
- Use accessible markup (labels, real buttons, headings) so tests and the
  Playwright MCP can target elements by role/label.
- Task specs live in `docs/tasks/T<n>-*.md`; implement them with the
  `/implement-feature <task-id>` skill.

## Domain rules

- Skill statuses: `demonstrated` (has evidence), `self-reported`,
  `confirmed-gap` (explicitly confirmed by the user), `unknown`.
- **Missing evidence is not missing ability.** Never infer `confirmed-gap` from
  absence of data; absence means `unknown`.

## Working rules

- Do not commit, push, or create branches without the user's explicit approval.
- No new dependencies without asking first.
- No unrelated refactoring; note out-of-scope findings instead.
- Never fabricate test output, screenshots, logs, timings, or observations —
  evidence for the assignment goes in `evidence/` and must be real.
- Never commit secrets, personal resume data, or `.claude/settings.local.json`.
- `.playwright-mcp/` is scratch output from the MCP server (gitignored); copy
  screenshots worth keeping into `evidence/` deliberately.
