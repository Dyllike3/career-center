# #13 Portfolio Recommendations — acceptance criteria (before implementation)

Base p3/12-gap-analysis; branch p3/13-portfolio. Existing shared types/endpoints preserved. Deterministic recommendations, no AI/provider calls.

- AC1 All recommendation routes require authentication; identity comes only from session. Foreign/missing/malformed job IDs return 404; saved records are owner scoped.
- AC2 GET /api/recommendations?targetJobId=<UUID> returns unsaved CareerRecommendation proposals derived afresh from this user's saved requirements and profile. GET without query returns saved recommendations. Nothing is written by GET.
- AC3 Demonstrated skills produce no proposal. Unknown/self-reported recommend adding evidence/clarifying, never imply inability. Only confirmed gaps propose practice work; prefer an existing project with a matching normalized skillName over a new project. Include grounded skillNames, rationale, bounded estimated hours and valid projectId only for improve-project.
- AC4 POST body {targetJobId, proposalIds} (1–50 unique UUIDs) saves only selected current proposals. Stale/forged selections rejected atomically; repeated acceptance does not overwrite. JSON/128KiB/validation limits and safe errors apply. No client-authored proposal is trusted.
- AC5 Memory and Supabase storage; migration 0020_recommendations with constraints, user isolation/RLS, authenticated-only grants and ownership enforcement for project references. Live SQL remains unverified without a test project.
- AC6 /portfolio provides saved-job picker, Generate suggestions, unchecked proposals, explicit Save selected recommendations, saved list, estimated hours, rationale, loading/error/empty states and accessible labels. Data remains after reload. No proposals are saved by generation.
- AC7 Tests cover categories, normalized project preference, no writes on GET, explicit subset acceptance, stale selection, two-user isolation, transport failures, repository failures, UI confirmation and E2E reload. New code ≥80% coverage where practical; overall ≥70%; typecheck/lint/build/E2E/security checks recorded.

No changes to Partner A's project UI or profile contract. Existing projects are read from the owner-scoped projects table in Supabase; memory source can be seeded in tests, while Partner A's project editor is still pending. No human review or live-service verification claimed.
