# Production setup: complete integrated Career Center

> **Latest verified status (Dec 14, 2026 PT):** OpenAI demo release: `9475c2f`, [PR #32](https://github.com/Dyllike3/career-center/pull/32), [main CI](https://github.com/Dyllike3/career-center/actions/runs/49470260911), [CodeQL](https://github.com/Dyllike3/career-center/actions/runs/49470260907). Production alias verified READY on deployment `dpl_ED6a6fWxKnLXG8WDgi3UJYp93dxk`. 749 tests and 30 Playwright E2E passed; 94.91% lines, 92.89% statements. The real OpenAI provider is explicitly enabled with a shared lifetime limit of 30 attempts and 8 per account. Read-only quota audit showed zero reservations. Update (same day, later): real authenticated extraction was observed in production through Playwright MCP, 2 of 4 authorized attempts, both `200` ([final QA](../evidence/p3/final-qa/README.md)). The owner reports Site URL corrected and successful public access/login; fresh signup email and the complete two-account browser matrix remain pending.

This runbook's earlier staging checks are historical; do not reapply live migrations. See [final execution handoff](final-execution-handoff.md).

Current release: [production record](../evidence/p3/deploy/production-release-2026-12-14.md), https://career-center-xi.vercel.app, main `9475c2f`. All seven original migrations, least-privilege correction and private AI quota migration applied; eight original RLS test groups passed, and the owner reports a passing quota fixture check (not observed by Claude). Main and candidate CI passed. The runbook below preserves the detailed reproduction checklist: **do not reapply existing migrations**. Consult the release record for completed checks. The signup Site URL/SMTP, independent public access, two-account live matrix and genuine review confirmations remain outstanding; the single-account matrix and real AI extraction were observed on 2026-12-14 ([final QA](../evidence/p3/final-qa/README.md)). Never publish credentials or token-bearing traces.

## 1. Before a cloud deployment

- [ ] Complete Partner A human review of the final candidate. Dependency Review already passed on #22/#24; preserve that gate.
- [x] Integration `p3/ab-integration` is published at `7caa91851f64ceeda48b951a4345bd965f2cbec9`; its own remote CI and CodeQL passed. Later documentation changes need review/checks before release.
- [x] OpenAI demo provider implemented and deployed; live authenticated fictional-input extraction observed 2026-12-14 ([final QA](../evidence/p3/final-qa/README.md)).
- [ ] Create/use a disposable Supabase test project before applying unfamiliar SQL to a production database. Verify PostgreSQL support for the migration syntax,including column-targeted composite-FK SET NULL.

## 2. Apply migrations in order (fresh project only)

| Order | File | Scope |
| --- | --- | --- |
| 1 |`supabase/migrations/0001_profile.sql` |skills,evidence,experiences,projects,replace_profile |
| 2 |`supabase/migrations/0002_interview.sql` |interview answers and one-pending-answer invariant |
| 3 |`supabase/migrations/0010_jobs.sql` |owned target jobs and cap |
| 4 |`supabase/migrations/0011_job_requirements.sql` |owned requirements,unique names and cap |
| 5 |`supabase/migrations/0020_recommendations.sql` |recommendations and project ownership |
| 6 |`supabase/migrations/0021_plans.sql` |plans,items,budget rules,atomic creation RPC,status-only grants |
| 7 |`supabase/migrations/0030_applications.sql` |application stages,dates,notes,owned job reference |
| 8 |`supabase/migrations/20261215040952_restrict_client_table_privileges.sql` |revoke unnecessary authenticated table-level privileges |
| 9 |`supabase/migrations/20261215051440_ai_demo_quota.sql` |private lifetime demo quota and authenticated reservation RPC |

- [ ] Review each migration and apply once in Supabase SQL Editor or the team's approved migration workflow. Do not edit an already-applied migration; use a new repair migration if needed.
- [ ] Record exact Git SHA,database version,migration order and success/error outputs. Do not mark a failing migration applied.
- [ ] Verify all 11 user-owned tables have RLS and appropriate grants/policies. Do not use a service-role key to “prove” isolation.

## 3. Execute all eight SQL isolation scripts

Run on the disposable test project after their prerequisites. Review the script first. These scripts create fictional users/rows and roll back. They must run their authenticated-role assertions; a privileged Table Editor view alone is not RLS evidence.

- [ ] `supabase/tests/rls_isolation.sql` — skills/evidence.
- [ ] `supabase/tests/rls_isolation_interview.sql` — interview pending/decision ownership.
- [ ] `supabase/tests/rls_isolation_history.sql` — experiences/projects.
- [ ] `supabase/tests/rls_jobs.sql` — jobs,limits,validation,isolation.
- [ ] `supabase/tests/rls_job_requirements.sql` — requirement ownership,cap,duplicates.
- [ ] `supabase/tests/rls_recommendations.sql` — owner access and foreign project rejection.
- [ ] `supabase/tests/rls_plans.sql` — plan/item isolation,capacity,status-only mutation,missing/null RPC items and atomic invalid-RPC rollback.
- [ ] `supabase/tests/rls_applications.sql` — owner access,stages and foreign job references.

Pass means no FAIL exception or unexpected error,expected result/row-count checks,then rollback. Not every script prints the same success text. Preserve sanitized outputs individually; don't invent a universal “passed” line.

Additional real-database checks:

- [ ] Cross-user SELECT/INSERT/UPDATE/DELETE and owner spoofing are denied as designed; anonymous requests have no grants.
- [ ] Composite job/requirement/plan/recommendation/application references reject foreign-owner IDs.
- [ ] Recommendation project-owner trigger works and normal project deletion behavior is understood.
- [ ] Plan creation rolls back parent and all items on any invalid item; no partial plan persists.
- [ ] Weekly/total capacity and advisory-lock behavior hold under overlapping writes; direct immutable task-field updates are denied,owner status updates work.
- [ ] Job/requirement hard caps and duplicate-name constraints behave under concurrency.
- [ ] Supabase/PostgREST numeric,date,array and nested-item mapping match the TypeScript adapters.
- [ ] Deleting jobs nulls or cascades dependent data exactly as the migration specifies; no unintended history loss.
- [ ] Application disjoint partial updates preserve both changes on the real backend.

## 4. Authentication and deployment configuration

Supabase:

- [ ] Email auth enabled; password policy and rate limits reviewed. Keep confirmation on for the real verification.
- [ ] Confirm-signup template uses the repository's server token-hash route:

```text
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/profile
```

- [ ] Site URL points to the exact deployment being tested. This template uses SiteURL and does not supply emailRedirectTo; the Redirect URLs list alone will not repair a wrong Site URL.
- [ ] Configure only intended preview/production redirects. Verify delivery using controlled test addresses,then invalid,expired and replayed links. Never publish the link/token.
- [ ] Use the project URL and **publishable** key. No service-role/secret key in the app or client bundle. [Supabase SSR guide](https://supabase.com/docs/guides/auth/server-side/nextjs).

Vercel owner configuration:

- [ ] Connect `Dyllike3/career-center` to the intended Vercel project; Next.js preset,repository root,existing package-lock/build scripts,and a compatible Node runtime (CI uses 24).
- [ ] Production branch remains main. Use **`p3/ab-integration`** for preview verification, not the old A-only `p3/8-release-readiness` branch. Record the exact deployed SHA; do not assume local documentation edits are published.
- [ ] Set both Preview and Production values before their builds:

| Name | Intended value |
| --- | --- |
|`CAREER_CENTER_BACKEND` |`supabase` (explicit recommended; URL also selects it) |
|`NEXT_PUBLIC_SUPABASE_URL` |the intended project's public URL |
|`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |its publishable key |
|`LLM_PROVIDER` |`openai` for approved Production demo |
|`OPENAI_API_KEY` |server-only Sensitive key configured by the owner; never expose or log |

- [ ] Do not set memory/fake backend, test-backend bypass flag or service-role key. Keep the approved OpenAI key server-only. Do not choose a fake provider on Vercel.
- [ ] Verify Preview and Production use the intended database/projects; isolate staging resources from real user data where possible.
- [ ] Redeploy after environment changes: running deployments keep their build-time values. [Environment variables](https://vercel.com/docs/environment-variables).
- [ ] Inspect first-deployment behavior carefully: current Vercel docs say a new project's first deployment is Production even from a nonproduction branch,and uses Production variables. Do not call an old-main first import the final release. Subsequent nonproduction-branch deployments are previews. Inspect environment,SHA and domain before sharing it. [Environments](https://vercel.com/docs/deployments/environments).
- [ ] Understand that `.github/workflows/deploy-check.yml` only smoke-tests a successful external deployment. It does not itself provision Vercel or implement deployment promotion. Configure the Git connection and verify real status events/results.

## 5. Two-user deployed feature matrix

For every row,use separate browsers or private sessions A and B. Keep only fictional data. Verify 401 JSON for signed-out APIs; foreign resources appear missing or inaccessible. Preserve screenshots without cookies/keys or real contacts.

| Feature | User A positive path | Isolation and negative path |
| --- | --- | --- |
| Auth |Sign up,confirm,sign in,sign out,refresh |Signed-out private routes redirect; invalid/expired/reused confirmation links show safe notice; no open redirect |
| Profile |Save four statuses and evidence,reload |B sees only own data; removing last evidence yields self-reported,never inferred gap |
| Experience/projects |Create/edit,reload,linked skills visible |B cannot read/change A; linking never changes skill status/evidence |
| Interview |Pending answer survives reload;Accept applies;Reject leaves profile |Explicit gap choice only;double accept/concurrent claim safe;B cannot see A answers |
| Jobs/requirements |Create/edit,reload,save selected confirmed requirements |Foreign IDs fail;body owner spoofing ignored;duplicate/cap/invalid quote rejected |
| Gap Analysis |Analyze saved job;counts/clarifications;edit profile and recompute |Missing data stays Unknown;B's profile never affects A;no analysis persistence |
| Portfolio |Existing project→improve proposal;unchecked selection→save→reload |No save on generation;stale rename/status selection rejected;foreign project unavailable |
| Planner |Create feasible plan,split tasks,total effort retained,status update/reload |Overcapacity rejected;foreign IDs inaccessible;failed RPC has no partial plan |
| Applications |Create/edit stage,date,notes,job link;filter;reload |B cannot see/change A;optional clears work;disjoint updates preserved |
| AI endpoints |One real fictional resume and one fictional JD extraction, verify proposals/explicit acceptance |Fail closed without saving on errors; quota denial before provider call; no fake fallback |

If real AI is required: seek explicit dependency/provider/cost approval,implement and independently review the real client,add per-user quotas/rate limits/timeouts,address planted-quote injection concerns,then test mocked failures and an approved live fictional-input smoke. Do not merely add a key to the existing stub.

## 6. Final release and evidence

- [ ] After required CI and human approvals,authorized maintainers merge reviewed prerequisites and the verified final integration with merge commits. This checklist is not merge authorization.
- [ ] Confirm the production deployment corresponds to the reviewed final main SHA; rerun relevant checks after retargeting/merging changes.
- [ ] Verify HTTPS,public home page,cookies,login,all private routes,two-user isolation,persistence and error states on the production URL.
- [ ] Run the existing smoke script against the real HTTPS URL (substitute the actual public origin):

```bash
DEPLOY_URL=https://YOUR-VERIFIED-DEPLOYMENT.vercel.app node scripts/deploy-smoke.mjs
```

- [ ] Confirm actual `/` 200 and signed-out `/api/me` 401 unauthorized. A smoke pass is only these checks,not full feature/RLS proof.
- [ ] Confirm the GitHub deployment-smoke workflow actually runs and records the correct URL; distinguish skipped/missing from succeeded.
- [ ] Review server logs for sensitive output,unexpected errors and remaining aborted-connection behavior. Inspect applicable security alerts;record accepted risks explicitly.
- [ ] Save sanitized deployment URL/SHA,environment,migration/RLS outputs,two-user notes and smoke result under `evidence/p3/deploy/`. Update status docs only from actual results.
- [ ] Update public README/demo/showcase with the verified production URL and honest AI limitations. Retain previous failed outputs and original Claude evidence.

## Evidence record template (blank)

```text
Operator / date (Pacific and UTC): [actual]
Deployment URL / environment / Git SHA: [actual]
Database project identifier (no keys) / PostgreSQL version: [actual]
Migration file / checksum / result: [one line per file]
RLS script / actual output / result: [one line per script]
Two-user matrix observations: [actual, including failures]
Smoke command / exit status / sanitized output: [actual]
Unresolved risks and next action: [actual]
```

Do not mark this runbook complete from CI alone: Playwright uses memory/fake backends, and mocked adapters do not execute PostgreSQL policies. All eleven user-owned tables are `skills`, `evidence`, `experiences`, `projects`, `interview_answers`, `target_jobs`, `job_requirements`, `recommendations`, `action_plans`, `action_items`, and `applications`.
