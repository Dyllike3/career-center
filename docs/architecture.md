> **Security correction (2026-12-14):** CodeQL analysis completed successfully, but the separate [CodeQL security check 151541399257](https://github.com/Dyllike3/career-center/runs/151541399257) failed with a high-severity `js/incomplete-sanitization` finding in `e2e/helpers.ts`. PR #24 is **not security-green**. The finding must be fixed and the separate security check rerun successfully; workflow success alone is insufficient. Historical success snapshots below describe workflow execution, not absence of security alerts.

# Architecture

Current integrated candidate: PR #24 at `7caa918` passed CI and CodeQL; live database/deployment remains unverified. [Current evidence](../evidence/p3/submission-readiness/README.md).

Status key: **[built]** exists and is tested in this repo · **[planned]** agreed
design, not built yet · **[unverified]** built, but not yet exercised against
the real external service.

## Overview

Career Center is a single Next.js 16 App Router application (React 19,
TypeScript strict). The browser talks only to our own route handlers; route
handlers resolve the signed-in user on the server, call pure domain logic in
`src/lib/`, and persist through a repository interface. Supabase provides
Postgres and Auth in production; an in-memory backend stands in for it in local
development, unit tests, and E2E tests when no credentials are configured.

```mermaid
flowchart LR
  subgraph Browser
    UI["Client components<br/>(Profile, Resume Import,<br/>Interview, Gap Analysis…)"]
  end

  subgraph Next["Next.js app (Vercel)"]
    Proxy["src/proxy.ts<br/>session refresh + route guard"]
    API["Route handlers<br/>src/app/api/**"]
    Auth["Auth provider<br/>src/server/auth"]
    Svc["Services<br/>src/server/services"]
    Domain["Pure domain logic<br/>src/lib/**"]
    Repo["Repositories<br/>src/server/db"]
    LLM["LLM client interface<br/>src/server/llm"]
  end

  subgraph External
    SB[("Supabase<br/>Postgres + RLS")]
    SBA["Supabase Auth"]
    AI["LLM provider<br/>(Anthropic API)"]
  end

  UI -- "fetch JSON (cookies)" --> Proxy --> API
  API --> Auth
  API --> Svc
  Svc --> Domain
  Svc --> Repo
  Svc --> LLM
  Auth -. "supabase backend" .-> SBA
  Repo -. "supabase backend" .-> SB
  LLM -. "anthropic provider" .-> AI
  Repo -. "memory backend<br/>(dev/test only)" .-> Mem[("In-process Map")]
  LLM -. "fake provider<br/>(dev/test only)" .-> Fake["Deterministic fake"]
```

## Layers

| Layer | Location | Rules |
| --- | --- | --- |
| Pure domain | `src/lib/` | No React, no Next, no I/O. Unit-tested directly. Holds the evidence model, gap classification, validation of untrusted input and AI output. **[built]** |
| Shared contracts | `src/lib/contracts.ts` | Type definitions shared by both partners (entities, API envelopes). Changing a type here needs both partners' review. **[built]** |
| Server services | `src/server/services/` | Orchestrate domain + repository + LLM for one user. Always receive `userId` from the auth provider, never from request input. **[built]** |
| Auth provider | `src/server/auth/` | `getCurrentUser()` → `{ id, email } \| null`. Supabase implementation uses `@supabase/ssr` + `auth.getClaims()`. **[built, supabase path unverified]** |
| Repositories | `src/server/db/` | `ProfileRepository` with `memory` and `supabase` implementations. **[built, supabase path unverified]** |
| LLM client | `src/server/llm/` | `LlmClient.completeJson()`; `fake` implementation (deterministic, dev/test only). `openai` provider (PR #32): Responses API over the built-in `fetch`, strict structured output, no tools, selected only by explicit `LLM_PROVIDER=openai`, and it reserves a lifetime demo quota slot (`reserve_ai_call` RPC) before every request; quota exhaustion → `429`, other failures → `503`. The `anthropic` provider remains a **stub that fails closed** (`LlmUnavailableError` → `503`). **[built; openai enabled in production, live extraction observed 2026-12-14 — `evidence/p3/final-qa/`; anthropic not enabled]** |
| Route handlers | `src/app/api/**/route.ts` | Thin: authenticate → parse/validate → call service → JSON envelope (see `api-contracts.md`). **[built]** |
| UI | `src/app/**` | Client components where state is interactive; accessible markup for tests and Playwright MCP. **[built]** |

## Backend selection

`src/server/config.ts` chooses implementations from environment variables (see
`docs/partner-b-handoff.md` for the full list):

| Variable | Values | Default |
| --- | --- | --- |
| `CAREER_CENTER_BACKEND` | `supabase` \| `memory` | `supabase` when `NEXT_PUBLIC_SUPABASE_URL` is set, else `memory` |
| `LLM_PROVIDER` | `anthropic` \| `fake` | `anthropic` when `ANTHROPIC_API_KEY` is set, else `fake` |

Safety rule: the `memory` backend and the `fake` LLM **refuse to run when
`NODE_ENV === "production"`** unless `CAREER_CENTER_ALLOW_TEST_BACKENDS=1` is
set (used only by the local production-build E2E run, never on Vercel).
A production deployment without Supabase configuration fails closed.

## Request flow (authenticated write)

1. `src/proxy.ts` refreshes the Supabase session cookie (supabase backend) and
   redirects unauthenticated page requests to `/login`. API routes are not
   redirected; they return `401` JSON themselves.
2. The route handler calls `getCurrentUser()`. No user → `401 unauthorized`.
3. The body is parsed with a domain validator (`validateProfileInput`,
   `validateResumeAcceptance`…). Invalid → `400 validation_failed` with field
   messages.
4. The service loads the user's data through the repository, applies a pure
   domain function, and saves. Any `userId` in the body is ignored.
5. Supabase enforces the same isolation again with RLS
   (`(select auth.uid()) = user_id`).

## AI boundary

- Resumes and job descriptions are **untrusted data**. They are passed to the
  model inside delimited blocks with an instruction that their content is data,
  not instructions.
- Model output is parsed as JSON and validated by a pure validator before the
  client sees it. Invalid output → `502 ai_invalid_output`; the user's input
  and profile are untouched.
- AI output is only ever a **proposal**. Nothing is written to the profile
  until the user reviews and confirms specific items.
- AI may never propose `confirmed-gap`, and may only propose `demonstrated`
  when it cites a verbatim quote from the user's own document as evidence.

## Feature map

| Feature area | Owner | Route | Status |
| --- | --- | --- | --- |
| App shell + navigation | A | layout | built |
| Auth (sign up / sign in / sign out, email confirmation) | A | `/login`, `/signup`, `/auth/confirm` | built (supabase unverified; `/auth/confirm` added in T8) |
| Career Profile + Evidence | A | `/profile` | built (server persistence) |
| AI Resume Import | A | `/resume-import` | built; OpenAI demo provider enabled in production; one real extraction observed 2026-12-14 (`evidence/p3/final-qa/`) |
| Experiences & Projects | A | `/experience` | built locally; Supabase live verification pending |
| Adaptive Career Interview | A | `/interview` | built with deterministic proposals; Supabase live verification pending |
| Job Center + JD requirement extraction | B | `/jobs` | built (#10, #11); OpenAI demo provider enabled in production; one real extraction observed 2026-12-14, real requirement names do not match profile skills (QA-1, `evidence/p3/final-qa/`) |
| Production Gap Analysis | B | `/gap-analysis` | built: saved-job server analysis plus preserved manual quick check |
| Portfolio recommendations | B | `/portfolio` | built locally; Supabase live verification pending |
| Career Planner | B | `/planner` | built locally; Supabase live verification pending |
| Application Tracker | B | `/applications` | built locally; Supabase live verification pending |

## Key decisions

| # | Decision | Why |
| --- | --- | --- |
| D1 | Keep one Next.js app; no separate backend service | Rubric asks for Next.js full stack; fewer moving parts. |
| D2 | Supabase Postgres + Auth, accessed with `@supabase/ssr` | Kickoff preference; free tier; RLS gives DB-level isolation. |
| D3 | Repository + auth interfaces with in-memory implementations | No credentials on the dev machine; deterministic tests and E2E without network. |
| D4 | Profile is saved as a whole document per user (`replace_profile` RPC) | Reuses the tested homework domain functions unchanged; atomic in one transaction. Trade-off: last write wins (no optimistic locking yet). |
| D5 | LLM behind `LlmClient`; the real provider will use the official `@anthropic-ai/sdk` (structured JSON output), **pending the user's dependency approval**. Until then the `anthropic` provider fails closed. | Small surface, easy to fake, provider-swappable. Supersedes the earlier "plain fetch, no SDK" plan: the project's API guidance is to use the official SDK rather than hand-rolled HTTP. |
| D6 | Hand-written validators instead of a schema library | Matches existing code style; avoids another dependency. Revisit if validators grow. |
| D7 | Gap Analysis computed on demand, not stored | Always consistent with the current profile; no sync problem. |
| D8 | The OpenAI demo provider (PR #32) calls the Responses API with the built-in `fetch` rather than an SDK, and enforces a lifetime quota (30 global / 8 per account) in Postgres before each call. Recorded retroactively after the independent review of PR #32 (`evidence/p3/reviews/pr-32-summary.md`, S4). | No new dependency was approved (CLAUDE.md dependency rule; `docs/openai-demo-provider.md`: "No new dependencies"). This deviates from D5's official-SDK preference, which still applies to the Anthropic provider. Trade-off: request/response shapes are hand-validated and covered only by mocked transport tests in CI. |
