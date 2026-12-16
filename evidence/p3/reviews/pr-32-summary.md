AI review (not a human review)

# PR #32 — bounded OpenAI demo extraction: /review-pr V3 summary

- Invocation: the user typed `/review-pr c7dea63...9475c2f` in a Claude Code desktop session on 2026-12-14. The skill launched the named sub-agents `pr-reviewer` and `security-reviewer` (both listed as registered agent types in that session) in parallel, in separate contexts. Each was given only the repo path, the range, the spec location, and the target name.
- Range: `c7dea63...9475c2f`. 13 files, +500/−13. Commits: 2df486a test, abab1ea feat, 8600491 style, 9475c2f merge.
- Spec: no `docs/issue-plan.md` entry exists. The reviewers used `docs/openai-demo-provider.md` plus CLAUDE.md, `architecture.md`, and `security.md`.
- Verbatim outputs: [pr-32-pr-reviewer.md](pr-32-pr-reviewer.md), [pr-32-security-reviewer.md](pr-32-security-reviewer.md). Each file has a provenance note: the harness transcript files were empty, so each was transcribed from the agent's hand-back message.

## Reviewer-output check (Phase 4.0)

| Reviewer | Required first line | Headings | Verdict | Findings table |
| --- | --- | --- | --- | --- |
| pr-reviewer | yes | C, L, E, A, R all present | Approve with changes | yes (19 rows) |
| security-reviewer | yes | SA1–SA8 all present | Approve with changes | yes (F1–F6) |

Process deviations the reviewers disclosed (kept as stated):

- **pr-reviewer:** `npx prettier` fetched prettier 3.10.3 from the npm registry into the npx cache. That breaks the skill's no-network rule. Its Prettier result is indicative only.
- **security-reviewer:** ran vitest through a `node_modules` junction, and that run refreshed a git-ignored Vite cache inside the repo's `node_modules`. The orchestrating session later removed only the junction (`LinkType=Junction`, `junction removed: True`). The repo's `node_modules` was left intact.

## Deduplicated findings

| ID | Source | C.L.E.A.R. | file:line | Severity | Finding | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | pr (R1) + sec (F1) | R | docs/security.md:66-67 | medium | Open gates "Needs a security review before the real AI provider is enabled" and "No rate limit on AI routes … Required before paid AI is enabled" are unchanged, and no review is recorded, although a paid provider is enabled | **confirmed**. `sed -n '/Open security review items/,/^## Local/p' docs/security.md` shows both rows still Open, and so does `git show origin/p3/final-qa-handoff:docs/security.md` (PR #33). |
| S2 | pr (E1) + sec (F3) | E | src/server/llm/openai.test.ts:147; both extract routes :29 | medium (pr) / low (sec) | The quota-denied test asserts only the parent `LlmUnavailableError`, and no route test covers the 429 mapping. The sec mutation removed the 429 branch and 31/31 tests still passed. | **confirmed**. `sed -n 143,150p openai.test.ts` shows `toBeInstanceOf(LlmUnavailableError)`. `errors.ts:4` has `LlmQuotaExceededError extends LlmUnavailableError`. `grep -rln "LlmQuotaExceeded\|429" src e2e` finds no route test file. |
| S3 | pr (C1) + sec (F5) | C | docs/api-contracts.md:36, :214 | medium (pr) / low (sec) | The routes return `429 ai_unavailable`, but the contract lists `ai_unavailable` as 503 only and says "only the fake provider answers today" | **confirmed**. `grep -n` shows lines 36, 98, and 214 unchanged. |
| S4 | pr (C2) + sec (F5) | C/A | docs/architecture.md:64, :134 | medium (pr) / low (sec) | The architecture doc still says the real provider is an anthropic "stub that fails closed". D5 says "use the official SDK rather than hand-rolled HTTP", but `openai.ts` uses `fetch`, and no decision record covers that. | **confirmed**. `grep -n` shows lines 64 and 134. |
| S5 | pr (E5) | E | README.md:23 | low | "All eight migrations applied" while the head has 9 migrations. The live fixture claim in `openai-demo-provider.md:11` has no evidence file. | **confirmed**. `ls supabase/migrations \| wc -l` gives 9. The same text is still on PR #33's README (line 27). |
| S6 | pr (C4) | C | docs/database-schema.md | low | The `ai_demo_quota` table and `reserve_ai_call` RPC are not documented | **confirmed**. `grep -c` gives 0. |
| S7 | pr (C3) | C | src/app/jobs/RequirementsPanel.tsx; jobs extract-requirements route | low | B-reserved JD-extraction files changed; authorship can't be determined | could-not-check (needs Partner B's human review) |
| S8 | pr (L1) | L | migration:28-29; openai.ts:53 | low | A null uid returns `false`, which is shown as 429 "limit reached" | not separately verified (low) |
| S9 | pr (L2) | L | openai.ts:84-85 | low | Invalid model JSON is mapped to 503, not `502 ai_invalid_output` | not separately verified (low) |
| S10 | pr (L3) | L | openai.ts:117-118 | low | Body-size rejection shows a generic "unavailable" message | not separately verified (low) |
| S11 | pr (L4) + sec (F4) | L/R | openai.ts:97; resumeImportService.ts:29; provider doc :9 | low | A failed or truncated call uses up an unrefunded reservation. The resume budget of 16000 tokens is clamped to 8192. | not separately verified (low; documented behavior) |
| S12 | pr (E2) | E | openai.ts:66-75 | low | Deleting the refusal or message-status branch survives the tests | not separately verified (low) |
| S13 | pr (E3) | E | openai.ts:42-44 | low | The memory-backend guard is untested | not separately verified (low) |
| S14 | pr (E4) | E | resume-import/page.tsx; RequirementsPanel.tsx | low | Privacy notices have no assertions | not separately verified (low) |
| S15 | pr (A1) | A | openai.ts:45-47, 91 | low | The LLM transport creates its own Supabase client and reads env directly | not separately verified (low) |
| S16 | pr (A2) | A | supabase/migrations/20261215051440_ai_demo_quota.sql | low | The timestamp migration name is outside the owner numbering ranges | not separately verified (low) |
| S17 | pr (R2) + sec (F2) | R | migration:37-38 | low | Four accounts or direct RPC calls can drain the shared 30-call pool | not separately verified (low; acknowledged in the doc) |
| S18 | pr (R3) | R | migration:5 | low | `grant usage on schema career_center_private to authenticated` | not separately verified (low) |
| S19 | sec (F6) | E/R | supabase/tests/ai_demo_quota.sql:7 | low | The fixture checks table privileges for `authenticated` only, not `anon` | not separately verified (low) |
| S20 | pr (R4) | R | openai.ts:7, 96 | low | The model id and `reasoning` parameter could not be verified offline | could-not-check offline. The production QA extraction in this session tests it live; see `evidence/p3/final-qa/`. |

The two reviewers do not contradict each other. Where they rated the same issue differently, the higher rating is used.

## Verdicts

- pr-reviewer: **Approve with changes.** Before enabling `LLM_PROVIDER=openai`, fix the contract and doc drift, add the 429 and quota-class tests, and record the security review.
- security-reviewer: **Approve with changes.** SA1–SA8 pass at code level. F1 and F3 should be resolved before enabling.

Note: the PR is already merged and, per the handoff, `LLM_PROVIDER=openai` is already enabled in production. The "before enabling" conditions are therefore open follow-ups, not merge blockers.

## Claims that cannot be verified offline (not passes)

- GitHub Actions and CodeQL runs cited in `docs/openai-demo-provider.md` (49469388220, 49469682650, 49469877477), and the "749 tests / 30 E2E" figures.
- The live Supabase migration, the rollback fixture, grants, and atomic-update concurrency. `supabase/tests/ai_demo_quota.sql` was not run by either reviewer.
- Vercel env (`OPENAI_API_KEY`, `LLM_PROVIDER`), the real OpenAI model id, and acceptance of the strict schema.
- Full typecheck/lint/E2E/build were not run by the reviewers. They ran 62 and 126 targeted tests respectively, and both passed.

## Approvals / decisions

No finding claims a missing approval. Partner B's sign-off on the JD-side files (S7) is a pending human-review item, not a recorded gap.

## Still needed

- REVISE: record fixed / accepted / deferred for each row in `pr-32-resolutions.md`.
- HUMAN REVIEW by the other partner (template below, unsigned).

```
## C.L.E.A.R. human review — PR #32 (reviewer: ____, date: ____)
### Context
### Logic
### Evidence
### Architecture
### Risk
Verdict:
```
