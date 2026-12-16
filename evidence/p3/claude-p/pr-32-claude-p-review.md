# C.L.E.A.R. review of PR #32: bounded OpenAI demo extraction

**This is an AI review. It does not replace the other partner's human review.**

**Scope:** I read the diff, the two extraction services and validators, and the related docs. I ran no tests, made no live OpenAI call and did not query the database. CI and live-migration results quoted in the PR are its own claims. `9475c2f` shows the PR is already merged, so the changes below would be a follow-up PR. Some docs were being edited while I reviewed, so recheck the documentation findings against the current tree.

**C - Context**

The code fits the architecture. `src/lib` is untouched, provider code stays in `src/server/llm`, and the route handlers stay thin. `strictSchema()` adapts copies of the shared schemas without changing them.

- **C1 (medium): the docs contradict the code.**
  - `docs/api-contracts.md` has no `429` row, lists only 400/401/413/502/503 for resume extraction, and says "only the fake provider answers today".
  - `docs/architecture.md` omits `openai` from the `LLM_PROVIDER` values. Decision D5 still says the real provider will use the official Anthropic SDK rather than hand-written HTTP.
  - `docs/security.md` still lists "No rate limit on AI routes" as open.
  - `README.md` says "All eight migrations applied", but this PR adds a ninth.
- **C2 (low):** `429` reuses the code `ai_unavailable`, so clients can't tell "quota used up" from "provider down" by code. Document this or add a separate code. A new code in `contracts.ts` needs both partners' review.

**L - Logic**

The domain rules hold:
- Both routes still run the existing validators. `confirmed-gap` proposals are rejected, and `demonstrated` without a verbatim quote is downgraded to `self-reported`.
- Strict mode makes the optional quote fields mandatory. The empty-string workaround is safe, because both validators drop an empty quote.
- Extraction still saves nothing.
- Key, schema and size checks run before the quota reservation, and the reservation runs before the request.
- The SQL update is atomic: concurrent calls lock the single row and recheck both caps.

Findings:

- **L1 (medium): unusable model output returns the wrong error.** In `src/server/llm/openai.ts`, `parseResponse()` throws `LlmUnavailableError` for broken JSON and incomplete output, so users get `503 ai_unavailable`. The architecture doc specifies `502 ai_invalid_output` for invalid output. The new tests lock in the current behavior.
- **L2 (medium): long resumes can fail every time and still use up quota.**
  - The service asks for 16,000 output tokens, but the client caps it at 8,192 with a 25-second timeout.
  - The validator accepts up to 100 proposals with 300-character quotes, and the prompt sets no limit on either. A dense resume could exceed the cap or the timeout.
  - The user then sees a generic 503. Each retry costs another of their 8 lifetime attempts.
  - Fix: limit the number of skills and the quote length in the prompt, and tell the user when the output was too long.
- **L3 (low):** An oversized request also returns "service is unavailable", which invites pointless retries. The 50,000-character limit makes this rare.

**E - Evidence**

The provider tests are good. They would fail if the reservation order, request limits, no-retry rule, key check or error masking broke. The test commit (`2df486a`) precedes the implementation (`abab1ea`).

- **E1 (medium): the 429 path is untested.** The quota-denied test only expects `LlmUnavailableError`, which is the parent of `LlmQuotaExceededError`. It would still pass if the quota error were removed. I found no route test for `429`. Assert the exact class, and test both routes.
- **E2 (medium): the SQL quota test is manual and works only once.** I found no reference to it in the GitHub workflows, and it aborts once any real call has been recorded. The caps therefore have no ongoing regression check.
- **E3 (low):** The diff adds no RED/GREEN output under `evidence/p3/tdd/`, which `docs/testing.md` requires for TDD features. It links to CI runs instead.
- **E4:** The PR correctly says that real extraction has not been tested live. The model name and request options are therefore unproven against the real API.

**A - Architecture**

The PR reuses `LlmClient`, `withUser`, the Supabase server client and the existing error mapping. It adds no npm dependency. OpenAI must be selected explicitly, and there is no fallback to the fake provider.

- **A1 (medium): record the approval.** This adds a new paid provider and departs from D5. The provider doc says the owner configured the key, but the diff doesn't record approval of the provider or its cost. Add that to the PR and update D5.
- **A2 (low):** `openai.ts` and `index.ts` import each other. The import back is type-only, so it is harmless at runtime.

**R - Risk**

| Criterion | Result |
| --- | --- |
| SA1 Identity | Pass. The quota function uses `auth.uid()` and accepts no user id. |
| SA2 Isolation | Pass by reading. The table is private, has RLS on and grants clients no access. |
| SA3 Input | Pass. Existing limits remain, plus a request size cap. |
| SA4 AI output | Pass. Validation and user confirmation are unchanged. |
| SA5 Untrusted documents | **Open**, see R1. |
| SA6 Secrets | Pass. I saw no key in the diff, and the key is read only on the server. |
| SA7 Safe errors | Pass. Provider details are not exposed, but see R2. |
| SA8 Dependencies | Pass. None added. |

- **R1 (high, process gate): the planted-quote review is still outstanding.** `docs/security.md` says this limitation "needs a security review before the real AI provider is enabled". A sentence planted in a resume can pass the verbatim check and support a `demonstrated` proposal. The user must still tick it, which limits the harm. This PR neither does that review nor records acceptance of the risk. Do one of these before setting `LLM_PROVIDER=openai`.
- **R2 (medium): failures can't be diagnosed.** A bad key, an unknown model, an OpenAI rate limit and a timeout all become "OpenAI request failed." Each one uses one of only 30 lifetime attempts. Log the HTTP status or a timeout flag on the server, never the response body.
- **R3 (low, disclosed): the shared quota is easy to drain.** Four accounts can use all 30 attempts by calling the RPC directly. This affects availability only, not cost or data. Preview and Production also share the quota if they use the same database.
- **R4 (low): the privacy notice is vague.** "When real AI is enabled" doesn't tell users whether it is enabled now. On the Jobs page, the notice also comes after the button.

**Verdict: REQUEST CHANGES**

The design is sound, and I found no secret leak, isolation flaw or domain-rule violation.

Before enabling the provider:
1. Complete the planted-quote security review, or record acceptance of the risk (R1).
2. Return `502` for unusable model output (L1).
3. Reduce failures on long resumes (L2) and log a safe failure reason (R2).
4. Test the `429` path precisely (E1).
5. Correct the docs (C1) and record the provider and cost approval (A1).

The other findings can be deferred if the reason is recorded. The other partner's human C.L.E.A.R. review is still required; I could not confirm from the diff whether it has happened.
