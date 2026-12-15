# Draft: Time-budgeted Career Planner (local #14)
Base `p3/13-portfolio`; head `p3/14-planner`. No remote PR/issue.

Select saved recommendations and a time budget to create a plan. All effort is retained, oversized work is rejected, tasks are split across weeks with due dates, and progress statuses persist. Includes memory/Supabase adapters, atomic creation RPC, RLS/composite owner FKs, SQL capacity checks, status-only update grants, guarded page and UI. No shared contracts/dependencies changed.

Criteria: `docs/issues/issue-14-planner.md`. RED `cfcc354`; GREEN `f20afa5`; REFACTOR subsequent commit. Validation: 459 tests; 92.19% overall line coverage; all18 serial E2E; typecheck/build pass; lint passes with two generated coverage warnings; audit0; secret scanner clean. Evidence in `evidence/p3/tdd/issue-14-planner/`. Earlier failed conversion/E2E outputs preserved; corrected final outputs are numbered05–11.

Separate Codex review: `evidence/p3/reviews/issue-14-initial.md`, `issue-14-final.md`. Resolutions: extend due-date horizon, preserve fractional estimates, reject missing/null RPC items, replace row locking with advisory locking compatible with narrowed privileges, explicitly revoke default table UPDATE then grant UPDATE(status), add component/repository/SQL tests. SQL scripts written but not executed; concurrency and live database behavior unverified.

Security SA1/2/3/6/7 locally covered; SA4/5 noAI; SA8 no added packages. Estimated100% AI-assisted new code by OpenAI Codex; Claude Code implemented earlier stack before reported usage limit. Separate Codex reviewer used; not Claude Code skill usage. No human review claimed; Partner A C.L.E.A.R. review required. Live Supabase/auth/RLS, AI, GitHubActions and Vercel remain unverified.

Pure behavior-preserving refactor commit: `7e53dff`. Review-fix commits above are distinguished from this structural extraction; targeted tests remain green. Final combined evidence is in the delivery report.
