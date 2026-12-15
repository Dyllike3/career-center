# PR #32 — REVISE: resolution of the /review-pr V3 findings

AI-assisted writer's resolution record, prepared 2026-12-14 PT on `p3/21-final-delivery`. It is not a human review. Finding IDs refer to [pr-32-summary.md](pr-32-summary.md). PR #32 is already merged, so these fixes are follow-up commits.

| ID | Sev. | Resolution | Where |
| --- | --- | --- | --- |
| S1 | medium | **Partially fixed (docs); decision deferred to the partners.** The `security.md` rows now state the facts: the provider was enabled without a recorded review; the lifetime quota partly addresses the rate-limit item. Whether to accept the planted-quote risk for the demo is a human decision and is not made here. | `docs/security.md` open items |
| S2 | medium | **Fixed** (tests only). The provider test asserts `LlmQuotaExceededError`, and a resume route test asserts 429 / `ai_unavailable` / generic message / nothing saved. Mutation checks: both fail when the behavior is broken. The JD route test is deferred to Partner B (reserved feature). | branch `p3/21b-quota-route-tests` (`9772037`, `3a707af`), merged into this branch |
| S3 | medium | **Fixed (docs).** Added a 429 row and updated the resume/JD endpoint notes. This is a shared contract doc, so **Partner B review is needed**. | `docs/api-contracts.md` |
| S4 | medium | **Fixed (docs).** Updated the LLM layer row and the feature map. Added decision D8 (fetch, no SDK, quota), recorded retroactively. | `docs/architecture.md` |
| S5 | low | **Fixed (docs).** The README migration count is corrected. The live fixture claim is labeled as reported, not observed by Claude. | `README.md` |
| S6 | low | **Fixed (docs).** Quota table and RPCs documented. Shared doc, so **Partner B review is needed**. | `docs/database-schema.md` |
| S7 | low | **Deferred to human review.** Partner B confirms the JD-side changes. | PR #32 human review |
| S8 | low | **Deferred.** Signalling a null uid separately needs a migration change; demo risk is low (the routes require a session first). | follow-up |
| S9 | low | **Deferred / accepted.** Invalid model JSON returns 503 instead of 502. The tests lock in the current behavior, and changing it is a contract change. | follow-up |
| S10 | low | **Deferred.** The size-cap message. | follow-up |
| S11 | low | **Accepted (documented).** No refund; output is clamped to 8,192 tokens. The live 574-character resume worked. | `docs/openai-demo-provider.md` |
| S12–S14 | low | **Deferred.** The refusal-branch, memory-guard and privacy-notice tests. | follow-up |
| S15–S16 | low | **Accepted.** The coupling is now documented in D8. Migration naming follows the timestamp precedent. | `docs/architecture.md` |
| S17 | low | **Accepted (documented)** as an availability risk. | `docs/security.md`, `docs/database-schema.md` |
| S18–S19 | low | **Documented.** Fixing the fixture `anon` check is deferred. | `docs/database-schema.md` |
| S20 | low | **Resolved by live check.** The model id and request shape worked in production: 2 real extractions returned 200. | `evidence/p3/final-qa/README.md` |

The additional local `claude -p` review ([../claude-p/pr-32-claude-p-review.md](../claude-p/pr-32-claude-p-review.md)) independently raised the doc drift, the 502/503 mapping and long-resume budget points above. It also suggested a separate error code for quota exhaustion (C2 there). That suggestion is deferred because it is a shared-contract change.

**HUMAN REVIEW:** still required from the other partner (C.L.E.A.R. template in the summary).
