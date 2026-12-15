# Production release — December 14, 2026 (Pacific)

## Verified release

- Release PR [#26](https://github.com/Dyllike3/career-center/pull/26) merged with both histories preserved; candidate `d1e1512f5ef6628a7be52b28c71b2592c6f3844e`, main merge commit `71f6503a96de8e09962fa6fc48a9147092b4232b`.
- Production URL: https://career-center-xi.vercel.app
- Vercel deployment ID: `dpl_5henpowE3gHGJNx8Z8L5VeYuxxAf`, target production, Git branch main, exact merge SHA above, READY; the production alias is assigned.
- [Release candidate CI](https://github.com/Dyllike3/career-center/actions/runs/49462848407): 737/737 tests, 30/30 Playwright E2E, 94.98% lines, 92.93% statements, 87.13% branches, 94.52% functions.
- [Main push CI](https://github.com/Dyllike3/career-center/actions/runs/49466101782) and [main CodeQL](https://github.com/Dyllike3/career-center/actions/runs/49466101821) concluded success. Dependency Review is PR-only and skipped on the main push, not a new pass. Both candidate CI summaries and the independent CodeQL security check passed.
- No paid AI provider was enabled. Resume/JD extraction is deliberately unavailable in production (503), with no fake fallback; the AI PR-review workflow was skipped.
- [Live Supabase evidence](https://github.com/Dyllike3/career-center/blob/939a7af52e672c55194a88b07d563a379c2118a0/evidence/p3/deploy/integration-db-verification.md): eight migrations including the least-privilege correction; eight SQL RLS test groups passed, 11 tables/44 policies, no remaining fixture accounts, client-grant regression passed.

## Production HTTP verification

ChatGPT used the authenticated Vercel connector to send application-session-free GET requests to the production alias. The connector may use temporary Vercel access; this is not an independent anonymous-internet accessibility test. The unauthenticated web fetch could not access the domain. Vercel protection remains configured for preview deployments, not deliberately removed globally.

| Request | Result |
| --- | --- |
| /, /login, /signup | 200, expected application pages |
| /profile, /interview, /experience, /gap-analysis, /jobs, /portfolio, /planner, /resume-import, /applications | Followed redirects to sign-in, final 200 |
| /api/me, /api/profile, /api/projects, /api/jobs, /api/recommendations, /api/plans, /api/applications | 401 unauthorized JSON |
| /auth/confirm without a token | Sign-in with invalid-confirmation notice, final 200 |

20/20 observed HTTP smoke checks satisfied the stated expectations. No error/fatal groups were returned by the Vercel runtime-log count query during the recent test window. These were not authenticated browser CRUD flows. No successful fresh signup-email delivery, public signed-out browser access, live extraction, concurrent database behavior, or successful GitHub deploy-check workflow is inferred from them.

## Review and release decision

Partner A requested continuing the technical release without waiting for the remaining personal review confirmations. This is a sequencing exception to the preferred review-before-merge process. No human approval is fabricated. Partner B previously submitted C.L.E.A.R. reviews and approvals on A PRs #1–#7. At Partner A's direction, ChatGPT posted AI-assisted C.L.E.A.R. COMMENT reviews on the following PRs (not APPROVE events):

[#16](https://github.com/Dyllike3/career-center/pull/16#pullrequestreview-6344622142) · [#17](https://github.com/Dyllike3/career-center/pull/17#pullrequestreview-6344622414) · [#18](https://github.com/Dyllike3/career-center/pull/18#pullrequestreview-6344622696) · [#19](https://github.com/Dyllike3/career-center/pull/19#pullrequestreview-6344622985) · [#20](https://github.com/Dyllike3/career-center/pull/20#pullrequestreview-6344623283) · [#21](https://github.com/Dyllike3/career-center/pull/21#pullrequestreview-6344623550) · [#22](https://github.com/Dyllike3/career-center/pull/22#pullrequestreview-6344623808) · [#23](https://github.com/Dyllike3/career-center/pull/23#pullrequestreview-6344624169) · [#24](https://github.com/Dyllike3/career-center/pull/24#pullrequestreview-6344624490)

The earlier [live QA](https://github.com/Dyllike3/career-center/blob/089d956d175c872ddb7bdd2629950de99a2a38a2/evidence/p3/deploy/qa/README.md) involved actual manual testing by Partner A and an AI-driven Playwright MCP run against A-only staging. The latter found 13 distinct issues and passed 53 checks. The latest integrated CI is a separate memory/fake-provider run. The remaining genuine personal sign-offs, including Partner B's review of [#25](https://github.com/Dyllike3/career-center/pull/25), remain required by the course. PRs #16–#25 and their branches were left available for review.

## Remaining live checks

1. In a private window, verify the production URL opens without a Vercel account. Set Supabase Auth Site URL to the production origin and verify email-confirmation delivery and redirect. Keep email confirmation enabled. Default SMTP restrictions can prevent graders from registering; use approved SMTP or a controlled demonstration account, never publish credentials.
2. Use separate controlled accounts to test actual Supabase-backed flows and persistence on production. Run the matrix in docs/production-setup.md; use only fictional data and redact screenshots. SQL checks do not prove browser or adapter behavior.
3. Decide whether course delivery permits the explicit unavailable-AI limitation. Real client implementation, approved provider credentials, quotas/cost controls and a real-model smoke test are required if live extraction is expected. No charges authorized.
4. Record genuine personal reviews, sprint history and standups; both partners finalize the blog and video and write their own reflections. Verify the exact Canvas instructions/deadline and Showcase receipt.
