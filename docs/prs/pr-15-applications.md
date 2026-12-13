# Draft: Application Tracker (local #15)
Base `p3/14-planner`; head `p3/15-applications`. No remote PR/issue.

Track applications with saved/applied/interviewing/offer/rejected/withdrawn stages, explicit application dates, notes and optional owned target jobs. Add/edit/cancel/filter UI retains input on failure and persists changes. Atomic partial updates preserve disjoint concurrent edits. Includes memory/Supabase adapters, migration0030 and RLS script. Contracts/dependencies unchanged.

Criteria `docs/issues/issue-15-applications.md`. RED `c3a0936`; GREEN `cea7d44`; REFACTOR subsequent commit. Final validation:475 tests,92.21% overall lines,19/19 serial E2E,typecheck/lint/build pass,audit0,secret scan clean. Genuine outputs `evidence/p3/tdd/issue-15-applications/final-*`; earlier typings failure retained.

Independent Codex review and resolutions: `evidence/p3/reviews/issue-15-final.md`, `issue-15-resolutions.md`. Fixed lost updates, retry/save overlap,false-empty state; added concurrency/retry tests. SA1/2/3/6/7 locally covered; SA4/5 no AI; SA8 no packages added. Partner A human C.L.E.A.R. review remains required.

Estimated100% AI-assisted new code by OpenAI Codex; earlier stack implemented with Claude Code before reported usage limit. Separate Codex reviewer; no Claude Code skill usage or human review claimed. Live Supabase/auth/RLS,realAI,Actions,Vercel unverified.

Pure behavior-preserving refactor commit: `d5f0086`. Review-fix commits above are distinguished from this structural extraction; targeted tests remain green. Final combined evidence is in the delivery report.
