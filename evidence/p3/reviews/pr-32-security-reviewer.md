> Provenance (added by the orchestrating session): transcribed from the named sub-agent's final hand-back message on 2026-12-14 (/review-pr V3, invoked by the user). The harness transcript file for the agent was empty (0 bytes), so a byte-exact copy could not be extracted. Content, findings, quotes and severities are unchanged, but some Markdown layout may differ from the original message.

AI security review (not a human review) — PR #32 "Merge bounded OpenAI demo extraction" (`git diff c7dea63...9475c2f`, head 9475c2f) — security-reviewer

This is an AI review. It does not replace the other partner's human review and is not a penetration test.

## Scope and method

- Diff: 13 files — `.env.example`, `README.md`, `docs/openai-demo-provider.md`, `src/app/api/jobs/[id]/extract-requirements/route.ts`, `src/app/api/resume-import/extract/route.ts`, `src/app/jobs/RequirementsPanel.tsx`, `src/app/resume-import/page.tsx`, `src/server/llm/errors.ts`, `src/server/llm/index.ts`, `src/server/llm/openai.ts`, `src/server/llm/openai.test.ts`, `supabase/migrations/20261215051440_ai_demo_quota.sql`, `supabase/tests/ai_demo_quota.sql`.
- Context read (unchanged files): `src/server/http.ts`, `src/server/services/resumeImportService.ts`, `src/server/services/jobRequirementService.ts`, `src/lib/resumeImport.ts`, `src/lib/jobRequirements.ts`, `docs/security.md`, `docs/architecture.md`.
- Head extracted to `C:\Users\<user>\AppData\Local\Temp\sec32` via `git archive 9475c2f | tar -x`. `git rev-parse HEAD` in `E:\career-center` = `9475c2fa91bc8ff864d5683fac77731b5e1e0c31`, tree clean.
- To run vitest in the extraction I created a directory junction from the extraction's `node_modules` to the repo's `node_modules` (no packages installed) and used a scratch config that points the Vite cache to scratch. **Side effect disclosed:** vitest still refreshed its results cache at `E:\career-center\node_modules\.vite\vitest\da39a3ee…\results.json` (mtime 2026-12-14 21:36:31), most likely from my run via the junction; the path is git-ignored and `git status --porcelain` remained empty.
- Mutation checks were done only in the scratch copy and reverted (originals copied back).
- No packages installed, no network, no live LLM or DB calls.

### Commands run (real output)

1. `node scripts/scan-secrets.mjs --tracked` (head, all tracked files):
   ```
   secret-scan: 693 file(s) clean
   exit=0
   ```
2. Secret scan of the 13 changed files in the extraction:
   ```
   secret-scan: 13 file(s) clean
   exit=0
   ```
3. Prettier check — **could not run**: `/e/career-center/node_modules/.bin/prettier: No such file or directory` (exit 127). `node_modules/prettier` is not installed locally and installing is not permitted. Formatting is UNVERIFIED.
4. `npm audit --offline --omit=dev` → `found 0 vulnerabilities` (offline, so no advisory data; weak signal). The diff does not touch `package.json` / `package-lock.json`.
5. Vitest (extraction) on `src/server/llm`, `src/app/api/resume-import`, `src/app/api/jobs`, `src/lib/resumeImport.test.ts`, `src/lib/jobRequirements.test.ts`:
   ```
   Test Files  8 passed (8)
        Tests  126 passed (126)
   ```
6. Mutation A — removed `await reserveDemoCall();` (`src/server/llm/openai.ts:120`):
   ```
   Tests  6 failed | 6 passed (12)
   ```
   (failures include "does not contact OpenAI when no quota reservation is available" and "fails closed when quota RPC fails"). The tests protect "reserve before sending".
7. Mutation B — removed the 429 branch (`src/app/api/resume-import/extract/route.ts:29`):
   ```
   Test Files  3 passed (3)
        Tests  31 passed (31)
   ```
   No test fails → the 429 mapping is untested (F3).

## SA1 Identity from session only — PASS

- Both routes still use `withUser` (`src/server/http.ts`: `const user = await getCurrentUser();`). No user id is read from body, query, or headers. The JD route takes only the job id from the path, and the service checks ownership with `repo.get(user.id, rawId.toLowerCase())` before any LLM call; a missing job returns `NOT_FOUND` (`jobRequirementService.ts`, `propose` → `ownJob`).
- The quota RPC has no arguments and takes identity only from the session JWT: `supabase/migrations/20261215051440_ai_demo_quota.sql:26` `uid text := auth.uid()::text;`. Server side: `src/server/llm/openai.ts` `const { data, error } = await db.rpc("reserve_ai_call");` using the cookie-bound client.

## SA2 Isolation — PASS (code level); live DB UNVERIFIED

- The PR adds no user-owned content table. The new table is a single row (`singleton boolean primary key default true check (singleton)`) with a `per_user` jsonb counter keyed only by `auth.uid()`.
- Deny-by-default for clients: `:13` `alter table career_center_private.ai_demo_quota enable row level security;` and `:14` `revoke all on table career_center_private.ai_demo_quota from public, anon, authenticated;`. There are no policies. This is an intentional deviation from the four `(select auth.uid()) = user_id` policies and is acceptable because clients have no table privileges at all; only the `security definer` function (`:22`) mutates it.
- Functions: `:42`/`:54` `revoke all on function … from public, anon, authenticated;` then `:43`/`:55` `grant execute … to authenticated;` → anon cannot call either. `search_path = ''` on both; catalog calls schema-qualified (`pg_catalog.jsonb_set`, `pg_catalog.to_jsonb`, `auth.uid()`).
- Limits are enforced in one atomic conditional UPDATE: `:37` `and calls < 30` / `:38` `and coalesce((per_user ->> uid)::integer, 0) < 8;`. A user cannot read another user's counter (no read function returns counts).
- `supabase/tests/ai_demo_quota.sql` checks grants, missing-identity denial, and the per-user/global caps — **not run by me** (no DB). The live 2026-12-14 run in `docs/openai-demo-provider.md` is the author's claim, not verified.
- Minor gap: the fixture's table-privilege check (`:7`) covers only `authenticated`, not `anon` (F6), though the migration does revoke `anon`.

## SA3 Input validated — PASS

- No new request input. Existing validators/limits still run before the service (`readJson(request, RESUME_LIMITS.maxChars * 4 + 1024)` + `validateResumeText`; `readJson(req, 1024)` + UUID check on the JD route).
- New outbound bound, checked before quota reservation: `openai.ts:117` `if (new TextEncoder().encode(body).length > MAX_BODY_BYTES) {` (tested: "rejects oversized outbound payloads before reservation"). Output tokens capped: `openai.ts:97` `max_output_tokens: Math.min(MAX_OUTPUT_TOKENS, Math.max(16, request.maxTokens)),`.

## SA4 AI output validated and confirmed — PASS

- `parseResponse` accepts only `status === "completed"`, rejects refusals and invalid JSON with fixed messages, and its result goes through the unchanged validators: `validateExtraction(raw, text, profile)` (rejects `confirmed-gap`; downgrades `demonstrated` without a ≥15-char verbatim quote to `self-reported`) and `validateRequirementExtraction`.
- Both extract services still save nothing ("Ask the model for proposals and validate them. Saves nothing."); acceptance is a separate route with its own validator.
- Strict mode now makes the quote field required, and the prompt adds "Return an empty string for an optional quote when none is available." An empty quote cannot satisfy the evidence rule: `findVerbatimQuote` returns `null` when `q.length < RESUME_LIMITS.minQuoteChars` (covered by the existing test "downgrades a quote that is too short to show concrete work", `resumeImport.test.ts:339`).
- `strictSchema` builds a new object and does not mutate the shared schema (test asserts `expect(EXTRACTION_SCHEMA).toEqual(request.schema);`).

## SA5 Untrusted documents — PASS (with the known open item)

- Prompt wrapping is unchanged (`buildExtractionPrompt` `<resume>` with planted closing tags neutralized; `buildRequirementsPrompt` `<job_description>` with tags neutralized). Prompt-injection tests exist: `src/lib/resumeImport.test.ts:3,42,220` (`INJECTION_RESUME`), `src/lib/jobRequirements.test.ts:26,35`.
- The new provider sends the instructions as the `developer` message and the wrapped document as the `user` message (asserted `expect(body.input[1].content).toBe(request.user);`). No tool execution: there is no `tools` field (asserted `expect(body.tools).toBeUndefined();`). Fixed URL with `redirect: "error"` (`openai.ts:132`) → no SSRF surface.
- The open item in `docs/security.md:66` — "Needs a security review before the real AI provider is enabled." — still applies; this PR makes a real provider enableable without addressing it (F1).

## SA6 No secrets — PASS

- Scans clean (quoted above). `.env.example` adds an empty name only: `OPENAI_API_KEY=` (no `NEXT_PUBLIC_` prefix). `grep` for `NEXT_PUBLIC_OPENAI|OPENAI_API_KEY` across `src`, `scripts`, `.github` finds only the server read `openai.ts:91` `const key = process.env.OPENAI_API_KEY;` and test fixture values (`"fixture"`, `"x"`, `""`). The key is never logged or put in an error; the header is built only inside the fetch call.

## SA7 Safe errors — PASS

- Every provider/network failure is replaced with a fixed message: `openai.ts:137` `} catch {` → `throw new LlmUnavailableError("OpenAI request failed.");`; RPC failure `:50` `} catch {` → `"AI quota verification failed."`. Tests confirm upstream text is not propagated (`rejects.toThrow(/^OpenAI request failed\.$/)` with "private upstream detail" / "private network detail").
- Clients get generic envelopes: `fail(429, "ai_unavailable", "The demo AI request limit has been reached.")` and the existing 503 text. `resume-import/extract/route.ts:32` logs `error.message`; all `LlmUnavailableError` messages in the new code are fixed strings with no resume text or provider data → acceptable. No raw model output reaches the client or the log.

## SA8 Dependencies — PASS

- `package.json`/`package-lock.json` unchanged; the provider uses built-in `fetch`. Architecture decision D5 (`docs/architecture.md:134`) still describes a planned `@anthropic-ai/sdk`; the hand-rolled HTTP provider for OpenAI is an unrecorded design change (F5, docs).

## Other checks

- CSRF: unchanged (both routes call `readJson` → `assertJsonRequest`). XSS: the new UI adds static text only. Open redirect: n/a. Workflows: no `.github` changes.
- Personal-data logging: none added. Resume/JD text is now sent to a third party when `LLM_PROVIDER=openai`; `store: false` (`openai.ts:95`) and privacy notices were added in `page.tsx` and `RequirementsPanel.tsx`.
- Fail-closed: the memory backend makes `reserveDemoCall` throw `"Database required"` → `LlmUnavailableError` (503); a missing key throws before reservation (`openai.ts:92`). A key alone does not select OpenAI (test asserts `resolveLlmProvider({ NODE_ENV: "development", OPENAI_API_KEY: "x" })` → `"fake"`).

### F1 (medium) — open security gate not resolved before enabling a real provider
`docs/security.md:66`: "**Open.** Needs a security review before the real AI provider is enabled." and `:67`: "No rate limit on AI routes | Open. Required before paid AI is enabled". This PR adds a working paid provider behind `LLM_PROVIDER=openai`. The lifetime quota (30 global / 8 per account) partly addresses `:67`, but `security.md` was not updated and `:66` was not reviewed or closed. **Fix:** before setting `LLM_PROVIDER=openai` on any deployment, update both rows: record the decision on the planted-quote limitation (e.g. accept it for a fictional-data demo, since the user must still tick each item) and state that the lifetime quota is the cost control, not a time-window rate limit.

### F2 (low) — shared global pool can be drained by account farming
`migration:37` `and calls < 30` together with `:38` (`< 8` per account): four sign-ups exhaust the demo for everyone, and a direct `public.reserve_ai_call()` call with a session JWT also burns quota without a provider call. The docs acknowledge this ("Direct invocation by an authenticated client could consume its allowance…"). Cost stays bounded, so the impact is availability only. **Fix:** accept and record for the demo, or limit to allow-listed demo accounts.

### F3 (low, evidence) — 429 quota mapping untested; provider test doesn't distinguish error types
The new 429 branches (`resume-import/extract/route.ts:29`, `jobs/[id]/extract-requirements/route.ts:29`) have no route test (mutation B: 31/31 still pass). In `openai.test.ts:147` the quota-denied case only asserts `rejects.toBeInstanceOf(` `LlmUnavailableError` (the parent class), so a regression that throws the generic error (503 instead of 429) would pass. **Fix:** assert `LlmQuotaExceededError` in the provider test, and add route tests for both endpoints with an overridden client throwing `LlmQuotaExceededError` → `429` with `ai_unavailable` and no echoed detail.

### F4 (low) — resume output capped below the service's token budget; failed calls consume quota
The resume service asks for `maxTokens: 16000` (`resumeImportService.ts:29`) but the provider clamps it (`openai.ts:97`). A long resume with up to 100 proposals can stop before completion; `parseResponse` then rejects it as not completed (503), and the reservation is not refunded ("No automatic refund"). **Fix:** document this, or request fewer proposals / a larger budget in the prompt; optionally show the remaining allowance.

### F5 (low, documentation) — architecture and API docs out of date
`docs/architecture.md:64` still describes the LLM layer as fake + anthropic "**stub that fails closed**", and D5 (`:134`) still describes the planned SDK provider; `docs/api-contracts.md` has no match for `429`, `reserve_ai_call`, or `openai`. **Fix:** add the OpenAI provider, quota RPC, and 429 response to `architecture.md` (layers, decisions) and `api-contracts.md`.

### F6 (low) — SQL fixture checks table privileges only for `authenticated`
`supabase/tests/ai_demo_quota.sql:7` `has_table_privilege('authenticated','career_center_private.ai_demo_quota','SELECT,INSERT,UPDATE,DELETE,TRUNCATE') then` does not check `anon` table privileges or `anon` execute on the private function. **Fix:** add matching `anon` checks.

## Verdict

**Approve with changes.** The code meets SA1–SA8 at the level I could check: reservation before every outbound call; fail-closed on missing key, DB, or quota; fixed error messages; no tools; existing validators and confirmation step unchanged. Before anyone sets `LLM_PROVIDER=openai` on a deployment, resolve F1 (the `docs/security.md` security-review gate) and F3 (route tests for 429). F2, F4, F5, and F6 can be recorded or deferred.

## Findings table

| # | SA / topic | file:line | Severity | Finding (quoted line) | Suggested fix |
|---|---|---|---|---|---|
| F1 | SA5 / A04 process | `docs/security.md:66-67` | Medium | `**Open.** Needs a security review before the real AI provider is enabled.` / `No rate limit on AI routes \| Open. Required before paid AI is enabled` — still open while a paid provider becomes enableable | Record the review decision and quota-as-cost-control in `security.md` before enabling `LLM_PROVIDER=openai` |
| F2 | A01/A04 abuse / availability | `supabase/migrations/20261215051440_ai_demo_quota.sql:37-38` | Low | `and calls < 30` / `and coalesce((per_user ->> uid)::integer, 0) < 8;` — four accounts or direct RPC calls drain the shared pool | Accept and record for the demo, or allow-list demo accounts |
| F3 | SA7 evidence | `src/app/api/resume-import/extract/route.ts:29`, `src/app/api/jobs/[id]/extract-requirements/route.ts:29`, `src/server/llm/openai.test.ts:147` | Low | `return fail(429, "ai_unavailable", "The demo AI request limit has been reached.");` untested (mutation: 31/31 still pass); test asserts only `rejects.toBeInstanceOf(` `LlmUnavailableError` | Assert `LlmQuotaExceededError`; add a 429 route test for both endpoints |
| F4 | Availability / cost | `src/server/llm/openai.ts:97`; `src/server/services/resumeImportService.ts:29` | Low | `max_output_tokens: Math.min(MAX_OUTPUT_TOKENS, Math.max(16, request.maxTokens)),` vs `maxTokens: 16000,` — truncated output → 503, quota not refunded | Document, or limit proposal count in the prompt |
| F5 | Docs / contracts | `docs/architecture.md:64,134`; `docs/api-contracts.md` | Low | `The anthropic provider is a **stub that fails closed**`; no mention of the OpenAI provider, quota RPC, or 429 | Update `architecture.md` and `api-contracts.md` |
| F6 | SA2 test depth | `supabase/tests/ai_demo_quota.sql:7` | Low | `has_table_privilege('authenticated','career_center_private.ai_demo_quota','SELECT,INSERT,UPDATE,DELETE,TRUNCATE') then` — `anon` not checked | Add `anon` table and private-function checks |

## Not verified

- The migration and `supabase/tests/ai_demo_quota.sql` against a real Supabase project (RLS, grants, concurrency of the atomic UPDATE, `auth.uid()` behavior inside a security-definer function called via a security-invoker wrapper). The 2026-12-14 live run in `docs/openai-demo-provider.md` is the author's claim.
- Any real OpenAI call: model name `gpt-6-luna`, strict-schema acceptance of the adapted schema, `reasoning`/`service_tier` parameters, refusal and incomplete shapes. Only mocked transport was tested.
- GitHub Actions / CodeQL / gitleaks runs and the run URLs cited in the docs.
- Prettier formatting (Prettier not installed locally).
- A meaningful `npm audit` (offline only).
- E2E, typecheck, lint, build (not run).
- Vercel environment configuration, including whether `LLM_PROVIDER` is currently set anywhere.

Files referenced: `E:\career-center\src\server\llm\openai.ts`, `E:\career-center\src\server\llm\openai.test.ts`, `E:\career-center\src\server\llm\index.ts`, `E:\career-center\src\server\llm\errors.ts`, `E:\career-center\src\app\api\resume-import\extract\route.ts`, `E:\career-center\src\app\api\jobs\[id]\extract-requirements\route.ts`, `E:\career-center\supabase\migrations\20261215051440_ai_demo_quota.sql`, `E:\career-center\supabase\tests\ai_demo_quota.sql`, `E:\career-center\docs\openai-demo-provider.md`, `E:\career-center\docs\security.md`, `E:\career-center\docs\architecture.md`.

Scratch left outside the repo: `C:\Users\<user>\AppData\Local\Temp\sec32` (contains a directory junction `node_modules` → `E:\career-center\node_modules`). Remove only the junction itself (e.g. PowerShell `(Get-Item <path>).Delete()`), not recursively, or the repo's `node_modules` would be deleted.

---

_Redaction note (2026-12-15, REVISE of the final-delivery review, S2): the local Windows account name in file paths was replaced with `<user>`. No other text was changed._
