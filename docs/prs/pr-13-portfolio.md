# Draft: Portfolio Recommendations (local #13)
Base `p3/12-gap-analysis`; head `p3/13-portfolio`. No remote PR/issue created.

Deterministic, grounded recommendations prefer relevant existing projects for confirmed gaps and ask for evidence/clarification for uncertain skills. Generation writes nothing; unchecked proposals require explicit subset selection. Content-derived IDs reject stale selections. Memory persistence and owner-scoped Supabase adapter, migration/RLS script, accessible UI and navigation included. No shared contract or dependency changes.

Acceptance: `docs/issues/issue-13-portfolio.md` AC1–AC7 locally covered; live RLS remains unverified. RED `0e817de`; GREEN `e0942e1`; REFACTOR subsequent commit. Validation: 445 tests, 92.14% overall lines, 17/17 serial E2E, typecheck/lint/build pass, registry audit 0 vulnerabilities, secret scan clean. Evidence: `evidence/p3/tdd/issue-13-portfolio/`. Failed initial prerender build preserved; fixed by declaring the authenticated page dynamic.

Independent reviews preserved verbatim in `evidence/p3/reviews/issue-13-codex-review.md` and `issue-13-followup.md`. Stale content and malformed-id findings fixed; additional state-change, subset, persistence and component tests added. SA1/2/3/6/7 satisfied locally; SA4/5 no AI; SA8 no new dependency. Human C.L.E.A.R. review by Partner A pending.

AI disclosure: estimated 100% AI-assisted new code by OpenAI Codex; earlier stack and recovery implementation by Claude Code before the reported usage limit. Separate Codex reviewer used. This is not Claude Code skill usage. No human review claimed. Existing projects can be read in Supabase; Partner A's project-management UI is pending, and memory tests seed source projects. Live Supabase/auth/RLS, real AI, Actions and Vercel unverified.

Pure behavior-preserving refactor commit: `5b33641`. Review-fix commits above are distinguished from this structural extraction; targeted tests remain green. Final combined evidence is in the delivery report.
