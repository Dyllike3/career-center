Independent read-only review found:

1. **P2 — Accepted late start dates create unreadable plans.** `src/lib/planner.ts:6,26,34`: `startDate: "2200-12-31"` passes validation, but the first due date becomes `"2201-01-06"`, which `isActionItem` rejects. POST persists the plan before the UI rejects its response. Supabase subsequently rejects the entire plan list through `readPlans`, preventing loading any saved plans. Allow scheduled due dates through the supported scheduling horizon or reject such starts before writing. Add boundary coverage.

2. **P2 — Valid fractional estimates are rejected.** `src/lib/planner.ts:20` requires `Number.isInteger(estimatedHours * 60)`, although AC2 and saved recommendation validation accept any finite positive estimate ≤200. For example, `0.07` hours passes `isRecommendation` but cannot be planned despite sufficient capacity. Either preserve arbitrary accepted effort or explicitly reconcile the criteria and upstream contract.

3. **Database validation gap — Missing RPC items bypass validation.** `supabase/migrations/0021_plans.sql:48`: when `items` is absent or JSON null, the condition evaluates SQL NULL rather than true. The RPC inserts a parent with zero items. Use an explicit null/type guard. Also, authenticated table grants permit direct mutations of titles, estimates, references, IDs and timestamps; ownership RLS does not enforce the API’s status-only mutation invariant.

4. **AC7 coverage remains incomplete.** Current tree contains domain tests, memory-backed route tests and E2E, but no Planner component tests, Supabase repository tests, or planner live SQL tests. In particular, there is no coverage for the date overflow, fractional effort, atomic RPC rejection, SQL weekly capacity, or direct database mutation constraints.

No edits or tests performed.
