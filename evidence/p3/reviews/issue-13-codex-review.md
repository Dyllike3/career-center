## Context

Reviewed Issue #13’s criteria, domain logic, service, repositories, routes, UI, migration, and tests. Scope respects existing contracts and separates proposals from explicit saving.

## Logic

**P1 — Changed proposals can be saved without confirmation.** `src/lib/portfolio.ts:11` uses the requirement ID as the proposal ID. `src/server/services/portfolioService.ts:16–20` regenerates proposals and checks only those IDs. Generate an `add-evidence` proposal, change the profile to `confirmed-gap`, then submit the original selection: the service saves a `new-project` or `improve-project` recommendation that the user never reviewed. Project changes produce the same problem. This violates AC4’s stale-selection rejection and weakens explicit confirmation. Derive stable UUID proposal IDs from recommendation content and relevant source state, then reject mismatches atomically.

**P2 — Malformed target-job IDs return inconsistent status.** `validatePortfolioSelection` rejects malformed `targetJobId` as validation, producing POST 400; AC1 explicitly specifies malformed job IDs return 404. GET correctly delegates this check to gap analysis.

## Evidence

Existing tests cover category behavior, normalized matching, authentication, memory isolation, generation without saving, malformed transport, generic read failures, deduplication, and one reload flow.

AC7 remains incomplete:

- The “stale” test submits an unrelated ID; it never changes a previously generated proposal.
- Explicit subset acceptance uses only one available proposal.
- No direct Supabase repository tests or component tests exist.
- Storage failure coverage tests listing only.
- No executed coverage or E2E results were inspected.

My targeted Vitest run could not start because sandbox permissions blocked Vite’s write into this worktree’s `node_modules/.vite-temp`; this is an execution limitation, not a test failure.

## Architecture

Thin authenticated routes, pure proposal logic, owner-bound repositories, and existing HTTP helpers fit project patterns. No new dependencies observed. Memory and Supabase save paths preserve existing records on repeated acceptance.

## Risk

Session-derived identity, owner-scoped queries, RLS policies, project ownership checks, safe HTTP errors, and JSON limits look appropriate on inspection. Live SQL remains explicitly unverified.

**Verdict: request changes**, primarily for content-aware stale proposal rejection and regression tests.
