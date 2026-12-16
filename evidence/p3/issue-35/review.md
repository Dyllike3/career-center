# Independent C.L.E.A.R. review — Issue #35

Separate Codex reviewer context `/root/issue35_clear_review`, requested by repository conventions. The review below is preserved verbatim. It is not Claude Code custom-agent usage or a human approval. Writer note: the transport diff reviewed in the working tree was subsequently committed as `53c9284` without functional changes.

---

Independent review: no blocking introduced findings.

Reviewed baseline `f777de3549c7288b8bed3162991a9aa5d60d4e43` through `60e897bd474f69a82d2644ec913caf3a357d6adc`, plus the working-tree transport extraction into `acceptSelection`. Review was read-only; no paid calls, edits, commits, or test executions.

### C — Context

The change fits Issue 35 and project conventions. Pure validation stays in `src/lib/jobRequirements.ts`; UI changes stay in client components. Existing authenticated acceptance routes and services are reused. Shared contracts, production configuration, dependencies, and exact gap-classification logic are unchanged.

The prompt explicitly requests concise individually grounded names, preserves multiword names, and retains experience qualifications in quotes (`src/lib/jobRequirements.ts:83–98`).

### L — Logic

Recognized wrapper names are rejected at acceptance without being silently transformed. AI proposals remain unchanged and unselected until a user chooses them. Edited proposals require a grounded name and verbatim quote.

Legacy correction adds a new entry through the existing POST route. It neither renames nor removes the original. Existing deduplication also prevents overwriting a previously saved concise skill.

Correction errors preserve typed input and the original requirement. The synchronous `busy` ref prevents repeated correction/save submissions, and controls disable removal while correction is pending. The transport extraction preserves method, headers, payload shape, and response handling.

No introduced accidental data rewrite or classification regression identified.

### E — Evidence

Tests meaningfully cover:

- Phrase acceptance rejection and explicit UI correction.
- Grounded names, false partial matches, invalid quotes, and genuine multiword names.
- Exact demonstrated/unknown classification without inferring confirmed gaps.
- Original identity, importance, and quote preservation during legacy correction.
- Failure/cancel behavior and foreign-user rejection.
- Persistence, reload, and downstream gap analysis through real local routes.

Recorded evidence reports 116 targeted tests passing, one Chromium E2E passing, and successful typecheck/lint. These are inspected writer results, not independently rerun results.

Separate RED (`1b71425`) and GREEN (`60e897b`) commits exist. The transport refactor was reviewed as an uncommitted working-tree diff.

Nonblocking coverage opportunity: add a pending-request UI test proving a double confirmation sends one POST and removal remains unavailable until completion.

### A — Architecture

No new dependencies or schema changes. Existing service/repository ownership checks remain in use. The small acceptance transport helper removes duplication without changing API semantics.

### R — Risk

No new secret exposure, raw model output logging, unsafe HTML rendering, external fetching, or authorization bypass identified.

Two existing limitations should remain accurately described:

1. **Preexisting acceptance semantics:** `validateRequirementAcceptance` allows manual names without a quote and does not independently require that every accepted name occurs in the description (`src/lib/jobRequirements.ts:247–298`). Strong correction grounding is enforced by the new client-side `validateRequirementCorrection`, not by a distinct server correction contract. Direct callers therefore retain the preexisting ability to submit a concise ungrounded manual requirement. This change does not introduce that capability.
2. **Preexisting concurrency behavior:** removal uses separate state rather than the shared synchronous busy ref, and Find/Save can still be initiated while deletion is pending (`src/app/jobs/useRequirements.ts:225–251`; `RequirementsPanel.tsx` action disabling). The newly added correction path checks pending removal and does not materially expand this existing race.

Verbatim grounding proves text presence, not semantic truth or preservation of every qualification. Explicit user review remains necessary. Human partner review is still required by repository conventions.

---

## Writer resolution record

- No blocking introduced finding required a code fix.
- Manual API acceptance semantics: retained for compatibility; explicitly documented in `docs/api-contracts.md` and the PR draft. Supplied quotes remain revalidated server-side; no new identity or persistence interface is introduced.
- Existing deletion concurrency: outside QA-1; retained and disclosed. No new correction request starts when removal is already pending.
- Pending-request test opportunity: nonblocking; existing busy-ref pattern is retained. Current tests verify correction failure/cancel and original-record preservation. Additional concurrency coverage is not claimed.
- Human Partner A review of the final QA-1 change and documentation is pending. No percentage, reflection, or human verdict is invented.
