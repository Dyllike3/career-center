# OpenAI extraction demo

The owner configured sensitive `OPENAI_API_KEY` values directly in Vercel for Production and Preview. No key value was retrieved or committed. Set `LLM_PROVIDER=openai` explicitly on an approved deployment after CI and database verification; having a key alone does not change the provider.

The server calls OpenAI's Responses API using the fixed model `gpt-6-luna`, strict Structured Outputs, no tools, standard tier, no automatic retries, `store: false`, a 25-second request timeout, a 220,000-byte serialized body cap and at most 8,192 output tokens (JD extraction at most 4,000). No new dependencies. Existing domain validators and explicit selection/accept routes remain in place. A privacy notice precedes extraction; do not submit private resumes or confidential job descriptions during the demo.

## Cost controls

Migration `20261215051440_ai_demo_quota.sql` creates a private, deny-by-default RLS table and an atomic reservation RPC using the session identity, with 30 lifetime attempts across both tasks and all deployments sharing this DB, at most 8 per account. The API must reserve before sending; missing quota, identity, configuration or DB failure prevents the outbound call. No automatic refund/reset/retry, including failed provider calls. Direct invocation by an authenticated client could consume its allowance and contribute to exhausting the shared demo pool, but cannot obtain the API key or trigger a provider call by itself. This limited demo is not a comprehensive public-service abuse prevention system. The project-level OpenAI budget is not assumed to be a hard billing cap.

Live DB migration and rollback fixture check completed on Dec 14, 2026 Pacific: no authenticated table privileges, no anonymous RPC execute, missing identity denied, per-user and global caps enforced, and zero reservations/fixture user keys after rollback. No user data modified. The private table deliberately has no RLS policies (advisor INFO); only the private function owner can update it. Existing leaked-password protection warning is unchanged.

The first test-only commit `2df486a` genuinely failed on the unimplemented provider ([RED run](https://github.com/Dyllike3/career-center/actions/runs/49469388220)). CI uses mocked provider transport, not the real key. Confirm real extraction in an authenticated browser with fictional data before claiming live provider success. Existing Anthropic stub and Claude-specific AI PR Review are separate and not enabled by this change.

References: [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create), [structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [model](https://developers.openai.com/api/docs/models/gpt-6-luna).

## Implementation validation

[Implementation run](https://github.com/Dyllike3/career-center/actions/runs/49469682650): 749/749 tests, 30/30 E2E, build, dependency/audit and secret checks passed. Coverage 94.91% lines, 92.89% statements. CodeQL and its separate security check passed. The quality job flagged three formatting issues; the locked formatter output was obtained in [read-only format run](https://github.com/Dyllike3/career-center/actions/runs/49469877477), and only those formatting corrections and documentation are applied here. Final PR CI still must pass. No live API request was made during automated validation.
