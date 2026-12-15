# OpenAI extraction demo

> **Latest verified status (Dec 14, 2026 PT):** OpenAI demo release: `9475c2f`, [PR #32](https://github.com/Dyllike3/career-center/pull/32), [main CI](https://github.com/Dyllike3/career-center/actions/runs/49470260911), [CodeQL](https://github.com/Dyllike3/career-center/actions/runs/49470260907). Production alias verified READY on deployment `dpl_ED6a6fWxKnLXG8WDgi3UJYp93dxk`. 749 tests and 30 Playwright E2E passed; 94.91% lines, 92.89% statements. The real OpenAI provider is explicitly enabled with a shared lifetime limit of 30 attempts and 8 per account. Read-only quota audit showed zero reservations. Update (same day, later): real authenticated extraction was observed in production by Claude Code through Playwright MCP. 2 of 4 authorized attempts were used, both returned 200, and proposals were saved only after explicit selection ([final QA](../evidence/p3/final-qa/README.md)). The single-account integrated browser matrix passed with one medium defect (QA-1: real-AI requirement names do not match profile skills in saved-job Gap Analysis). The owner reports Site URL corrected and successful public access/login. Fresh signup email and two-account browser isolation remain pending: no second confirmed test account was available.

The owner configured sensitive `OPENAI_API_KEY` values directly in Vercel for Production and Preview. No key value was retrieved or committed. Set `LLM_PROVIDER=openai` explicitly on an approved deployment after CI and database verification; having a key alone does not change the provider.

The server calls OpenAI's Responses API using the fixed model `gpt-6-luna`, strict Structured Outputs, no tools, standard tier, no automatic retries, `store: false`, a 25-second request timeout, a 220,000-byte serialized body cap and at most 8,192 output tokens (JD extraction at most 4,000). No new dependencies. Existing domain validators and explicit selection/accept routes remain in place. A privacy notice precedes extraction; do not submit private resumes or confidential job descriptions during the demo.

## Cost controls

Migration `20261215051440_ai_demo_quota.sql` creates a private, deny-by-default RLS table and an atomic reservation RPC using the session identity, with 30 lifetime attempts across both tasks and all deployments sharing this DB, at most 8 per account. The API must reserve before sending; missing quota, identity, configuration or DB failure prevents the outbound call. No automatic refund/reset/retry, including failed provider calls. Direct invocation by an authenticated client could consume its allowance and contribute to exhausting the shared demo pool, but cannot obtain the API key or trigger a provider call by itself. This limited demo is not a comprehensive public-service abuse prevention system. The project-level OpenAI budget is not assumed to be a hard billing cap.

Live DB migration and rollback fixture check completed on Dec 14, 2026 Pacific: no authenticated table privileges, no anonymous RPC execute, missing identity denied, per-user and global caps enforced, and zero reservations/fixture user keys after rollback. No user data modified. The private table deliberately has no RLS policies (advisor INFO); only the private function owner can update it. Existing leaked-password protection warning is unchanged.

The first test-only commit `2df486a` genuinely failed on the unimplemented provider ([RED run](https://github.com/Dyllike3/career-center/actions/runs/49469388220)). CI uses mocked provider transport, not the real key. Confirm real extraction in an authenticated browser with fictional data before claiming live provider success. Existing Anthropic stub and Claude-specific AI PR Review are separate and not enabled by this change.

References: [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create), [structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [model](https://developers.openai.com/api/docs/models/gpt-6-luna).

## Implementation validation

[Implementation run](https://github.com/Dyllike3/career-center/actions/runs/49469682650): 749/749 tests, 30/30 E2E, build, dependency/audit and secret checks passed. Coverage 94.91% lines, 92.89% statements. CodeQL and its separate security check passed. The quality job flagged three formatting issues; the locked formatter output was obtained in [read-only format run](https://github.com/Dyllike3/career-center/actions/runs/49469877477), and only those formatting corrections and documentation are applied here. Final PR CI and main CI passed; the owner-authorized OpenAI production release was merged and deployed. No live API request was made during automated validation.

## Live authenticated extraction (2026-12-14 PT)

Observed by Claude Code through Playwright MCP on the production alias, with an owner-signed-in account and fictional data ([QA record](../evidence/p3/final-qa/README.md)). Two of the four owner-authorized attempts were used, and both returned `200`:

- **JD:** 5 validated suggestions, with 1 dropped by the validator as not in the description. Nothing was saved until 4 were selected; exactly those 4 were saved.
- **Resume:** 9 proposals, 8 Demonstrated each with a verbatim quote and 1 Self-reported without a quote. No confirmed-gap. At the time the page showed new proposals pre-selected; 7 were unticked, leaving 2, and nothing was saved until Add was clicked. Exactly those 2 were added. (Proposals have since been made opt-in, start unselected, in the final REVISE pass; that change is local and not yet deployed or re-checked with the real provider.)

The quota database was not read. If the reported 0/30 starting point is correct, 2/30 global and 2/8 for that account are expected to be used.

Known issue QA-1 (Partner B): real requirement names are phrases ("Experience with React"), so saved-job Gap Analysis never matches profile skills ("React") and shows Unknown.
