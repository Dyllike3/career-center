# CLAUDE.md — Career Center

Evidence-based career planning app. Started as a single-person homework
project (T1 Career Profile, T2 Gap Analysis, `/implement-feature` V1/V2,
Playwright MCP); now the **P3 production project, built by two partners**.
Standalone repo: it must not depend on or modify the user's other projects
(PCC, NoteWise, Idea Inbox).

## Modules (imported)

@docs/architecture.md
@docs/conventions.md
@docs/testing.md
@docs/security.md
@docs/claude-workflow.md

Reference, not imported (read when relevant): `docs/product-requirements.md`,
`docs/api-contracts.md`, `docs/database-schema.md`, `docs/team-ownership.md`,
`docs/issue-plan.md`, `docs/p3-checklist.md`, `docs/partner-b-handoff.md`.

## Stack

- Next.js 16 (App Router, `src/app/`, `src/proxy.ts`), React 19, TypeScript strict
- Supabase Postgres + Auth via `@supabase/ssr` (production); in-memory backend for dev/tests
- Server-side LLM calls behind `LlmClient` (`src/server/llm`); fake provider for dev/tests
- Vitest 5 + Testing Library + jsdom; Playwright E2E; Playwright MCP for agent browser checks
- Vercel deployment (pending credentials)

## Commands

| Purpose | Command |
| --- | --- |
| Dev server | `npm run dev` (http://localhost:3000) |
| Typecheck | `npm run typecheck` |
| Lint | `npm run lint` |
| Unit + integration tests | `npm test` |
| Coverage | `npm run test:coverage` |
| E2E tests | `npm run test:e2e` (own dev server on port 3100, memory backend, fake LLM) |
| Build | `npm run build` |
| MCP smoke check | `node scripts/mcp-handshake.mjs` |

## Domain rules

- Skill statuses: `demonstrated` (has evidence), `self-reported`,
  `confirmed-gap` (explicitly confirmed by the user), `unknown`.
- **Missing evidence is not missing ability.** Never infer `confirmed-gap` from
  absence of data; absence means `unknown`.
- AI output is a proposal. Never save AI-extracted claims or status changes
  without the user's explicit confirmation. AI never proposes `confirmed-gap`
  and may propose `demonstrated` only with a verbatim quote from the user's
  own document. Never invent experience, qualifications, or evidence.

## Working rules

- Partner split: see `docs/team-ownership.md`. Do not implement Partner B's
  reserved features; shared contracts, fixtures, and marked stubs are fine.
  Never fabricate either partner's commits, reviews, standups, or reflections.
- Local branches, worktrees, and commits on feature branches are fine. **Do not
  push, open/modify GitHub issues or PRs, change repo settings, or merge into
  `main` without the user's explicit approval.** Never commit new work to `main`.
- Do not rewrite or edit historical commits or homework evidence
  (`evidence/skill-v1/`, `evidence/skill-v2/`, `evidence/mcp/`,
  `docs/skill-versions/`). New evidence goes under `evidence/p3/`.
- New dependencies need the user's approval (record it in the PR).
- No paid services or paid API calls without approval.
- No unrelated refactoring; note out-of-scope findings instead.
- Never fabricate test output, screenshots, logs, timings, or observations.
- Never commit secrets, real resume data, `.env*`, or `.claude/settings.local.json`.
- `.playwright-mcp/` is scratch output (gitignored); copy screenshots worth
  keeping into `evidence/p3/` deliberately.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
