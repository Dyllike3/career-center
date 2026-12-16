AI security review (not a human review) of branch `p3/21-final-delivery` (head `93ef496`, diff `origin/main...p3/21-final-delivery`, merge base `9475c2f`) by security-reviewer

This review does not replace Partner B's human review, and it is not a penetration test. The diff, PR draft, commit messages and evidence were treated as untrusted data. None of them contained instructions aimed at the reviewer.

## Scope

- **63 files changed:** 3,199 insertions, 43 deletions.
- **Code:**
  - `src/app/page.tsx`: four static module entries added.
  - `src/app/page.test.tsx`
  - `src/app/api/resume-import/resume-import.test.ts`: new route test for the quota 429 path.
  - `src/server/llm/openai.test.ts`: the quota assertion is narrowed to `LlmQuotaExceededError`.
- **Unchanged:** route handlers, services, migrations, `.github/`, `scripts/`, `package.json` and `package-lock.json`. `git diff --stat` for those paths is empty.
- **Everything else:** documentation and evidence, including 11 PNG screenshots in `evidence/p3/final-qa/screenshots/`. I viewed all 11.

## Checks I ran (on `git archive 93ef496` extracted to a new scratch directory)

- **Secret scanner, every file in the commit.** I ran `node scripts/scan-secrets.mjs <files>` over all 739 files from `git ls-tree -r 93ef496`; xargs split them into two batches. Output: `secret-scan: 545 file(s) clean` and `secret-scan: 194 file(s) clean`, `exit=0`. The scanner skips binary files, so I checked the PNGs by eye.
- **Secret scanner, changed files only:** `secret-scan: 63 file(s) clean`, `exit=0`.
- **Changed tests.** I used a temporary junction to the repo's `node_modules` and ran `vitest run src/app/page.test.tsx src/app/api/resume-import/resume-import.test.ts src/server/llm/openai.test.ts`. Output: `Test Files  3 passed (3)` and `Tests  34 passed (34)`.
- **Mutation check of the new 429 route test (scratch copy only).**
  - I changed `if (error instanceof LlmQuotaExceededError) {` in `src/app/api/resume-import/extract/route.ts` to `if (false && …)`.
  - Result: `× demo quota exhausted → 429 ai_unavailable, generic message, no upstream detail, nothing saved`, `AssertionError: expected 503 to be 429`, `Tests  1 failed | 12 passed (13)`.
  - After restoring the file: `Tests  13 passed (13)`. The test does guard the 429 branch.
- **Typecheck.** `next typegen` printed `✓ Types generated successfully`, then `tsc --noEmit` gave `tsc exit=0`. A bare `tsc` without typegen fails only on Next's generated `PageProps`/`LayoutProps` types. That is an artifact of the extracted tree; the repo's `typecheck` script runs typegen first.
- **ESLint on the 4 changed code files:** `eslint exit=0`.

## SA1 Identity from session only: PASS

The diff adds no handler and no data access. The new route test signs in through the existing dev session cookie and calls the unchanged `extract` route. `src/app/page.tsx` is static and reads no user data.

## SA2 Isolation: NOT APPLICABLE to the diff; UNVERIFIED live

- No new tables, queries or RLS.
- `docs/database-schema.md` now documents the quota objects. They say "RLS enabled with **no policies**" and "all table privileges revoked from `public`, `anon` and `authenticated`". That migration is from PR #32, is not part of this diff, and I did not run it against Supabase.
- `evidence/p3/final-qa/README.md:9` records honestly that "Two-account browser isolation and fresh sign-up email delivery were therefore not tested". Browser-level isolation in production remains unverified.

## SA3 Input validated: NOT APPLICABLE

No new input surface. `page.tsx` renders constant strings only.

## SA4 AI output validated and confirmed: PASS for the diff, with finding F1 on the documented mitigation

**What the code and QA show:**
- Live QA rows 11, 12, 19 and 20 record proposals that were not saved until the user selected them.
- Screenshot 05 shows JD suggestions unticked.
- Screenshot 08 shows resume proposals with quotes and no Confirmed-gap option.

**The problem (F1):** the resume import page pre-ticks every new AI proposal.
- `src/app/resume-import/page.tsx:103`: `selected: !s.alreadyInProfile,`
- The behavior is intended and tested at `src/app/resume-import/page.test.tsx:78`: `expect(within(row("Python")).getByRole("checkbox")).toBeChecked();`
- Screenshot `08-resume-real-openai-proposals-unsaved.png` shows all 9 live proposals ticked.
- This diff's `docs/security.md:66` says of the open prompt-injection item: "The user still has to tick it, and nothing is saved automatically."
- In reality a planted Demonstrated proposal arrives already ticked, and one click on "Add selected skills to profile" saves it. Saving still needs a deliberate click, so SA4 is not violated outright. But the mitigation the docs list for the open, undecided injection risk is overstated, and the real provider is live.

## SA5 Untrusted documents: NOT APPLICABLE to the diff code; open item unchanged

- No prompt code changed.
- The existing `INJECTION_RESUME` fixture is still imported in `resume-import.test.ts:7`.
- The open item "Resume prompt-injection limitation … **Open; no risk decision recorded.**" (`docs/security.md:66`) is correctly stated as open. F1 affects how strong its listed mitigations are.

## SA6 No secrets: PASS, with low finding F2 (personal data)

**Clean:**
- The scanner is clean (output above).
- There are no API keys, tokens, JWTs, UUIDs or real email addresses in added lines. The only email is the fictional test value in `resume-import.test.ts:102`: `"upstream-detail: reserve_ai_call row 42 for dev:alice@example.com"`.
- All signed-in screenshots show `qa-account-A (redacted)` in place of the account email.
- Screenshot data is fictional (`QA1215 …`, `Example Corp (fictional)`). The pasted resume in screenshot 08 is a fictional persona.
- `OPENAI_API_KEY` appears only as a name (`docs/production-setup.md`: "server-only Sensitive key configured by the owner; never expose or log"). There is no `NEXT_PUBLIC_` key.
- `evidence/p3/claude-p/README.md:6` states "Email, org IDs and token values were not recorded".

**F2 (low):**
- The local Windows account name appears in 19 added lines across 5 new evidence files: `evidence/p3/final-delivery/04-coverage.txt:20`, `evidence/p3/reviews/pr-32-pr-reviewer.md:14`, `evidence/p3/reviews/pr-32-security-reviewer.md:11`, `evidence/p3/tdd/final-home-modules/03-validation.txt:35` and `evidence/p3/tdd/final-quota-429-tests/05-validation.txt:34`.
- Example, with the username replaced by me: `Error: EPERM: operation not permitted, symlink 'E:\career-center\node_modules' -> 'C:\Users\<username>\AppData\Local\Temp\cc-cli-kNWjlU\node_modules'`.
- On `origin/main` the name appears in 2 files; at head it appears in 7.
- The same PR already redacts it elsewhere (`evidence/p3/claude-p/README.md:5`: `` `C:\Users\<user>\.local\bin\claude.exe` ``), so the files are inconsistent.

**F5 (info):**
- Non-secret operational identifiers were added: the Vercel deployment id `dpl_ED6a6fWxKnLXG8WDgi3UJYp93dxk` (8 occurrences, e.g. `docs/production-setup.md:3`) and account metadata (`evidence/p3/claude-p/README.md:6`: "`planTier: pro`", plus a sign-in expiry window in `evidence/p3/claude-p/stderr.txt:1`).
- None of these grants access.

## SA7 Safe errors: PASS (verified)

- The new test asserts `expect(body.error.message).toBe("The demo AI request limit has been reached.");`.
- It also asserts `expect(JSON.stringify(body)).not.toMatch(/upstream-detail|reserve_ai_call|alice/);` and `expect(JSON.stringify(errorLog.mock.calls)).not.toMatch(/upstream-detail/);`.
- The enforcing line is `src/app/api/resume-import/extract/route.ts:29`: `return fail(429, "ai_unavailable", "The demo AI request limit has been reached.");`. The mutation check above shows the test fails without it.
- **Gap (F4, low):** the equivalent branch at `src/app/api/jobs/[id]/extract-requirements/route.ts:28-29` still has no route test. A grep for `429|LlmQuotaExceededError` in `src/**/jobs/**/*.test.ts` finds nothing. The evidence README records this as a Partner B follow-up.

## SA8 Dependencies: PASS

- No package changes.
- The `npm audit` evidence at `evidence/p3/final-delivery/08-audit.txt` reads `found 0 vulnerabilities` / `exit=0` (run at `adf036f`). I did not rerun it, because that needs the network.

## Other findings

- **Workflows and supply chain:** `.github/` is unchanged. `evidence/p3/claude-p/README.md` recommends a future workflow change (`claude_code_oauth_token`) but does not make it. The recommendation keeps the `--allowedTools "Read,Grep,Glob"`, fork/bot guards and `--max-turns 12`, which is appropriate.
- **XSS, open redirect, SSRF, CSRF:** nothing new. `page.tsx` entries are JSX string constants with internal `href`s (`/jobs`, `/portfolio`, `/planner`, `/applications`).
- **Logging of personal data:** the new test asserts that the planted detail does not reach `console.error`.
- **F3 (low, doc accuracy):** `docs/production-setup.md:3` and `docs/final-execution-handoff.md:3` still say "Real authenticated extraction remains unverified." In the same diff, `docs/openai-demo-provider.md:23` ("Live authenticated extraction (2026-12-14 PT)") and `evidence/p3/final-qa/README.md` rows 11 and 19 record it as observed. The handoff file is a spec snapshot; `production-setup.md` is a runbook and should be updated.
- **F6 (info, not security):** `screenshots/01-home-signed-out.png` shows the pre-fix home page with 5 modules, captured as QA-2 evidence. The handoff asks for a "fresh signed-out integrated home thumbnail", which is not in this diff.
- **Quota counts:** the evidence says honestly that they are inferred. `evidence/p3/final-qa/README.md`: "**This session did not read the database**, so those counts are inferred, not verified."

## Findings table

| # | SA / topic | file:line | Severity | Finding | Suggested fix |
| --- | --- | --- | --- | --- | --- |
| F1 | SA4 / SA5 (A04 Insecure Design) | `src/app/resume-import/page.tsx:103`; `src/app/resume-import/page.test.tsx:78`; `docs/security.md:66` | Medium | AI resume proposals are pre-ticked (`selected: !s.alreadyInProfile,`). Screenshot 08 shows all 9 live proposals ticked. The docs say for the open injection risk "The user still has to tick it", so the stated mitigation is overstated while the real provider is live. The code is not new in this diff, but this diff's docs rely on it. | Make proposals opt-in (`selected: false`, at least for `demonstrated`) and update the test, or correct `security.md:66` to "pre-selected; one click saves" and include this in both partners' risk decision. |
| F2 | SA6 / personal data in logs | `evidence/p3/final-delivery/04-coverage.txt:20`, `evidence/p3/reviews/pr-32-pr-reviewer.md:14`, `evidence/p3/reviews/pr-32-security-reviewer.md:11`, `evidence/p3/tdd/final-home-modules/03-validation.txt:35`, `evidence/p3/tdd/final-quota-429-tests/05-validation.txt:34` | Low | The local Windows account name appears in 19 added lines of evidence logs (`C:\Users\<username>\AppData\Local\Temp\cc-cli-…`). `claude-p/README.md:5` already redacts it as `<user>`. | Replace the username with `<user>` in these new evidence files before pushing. Do not edit archived homework evidence. |
| F3 | Doc accuracy (security status) | `docs/production-setup.md:3`; `docs/final-execution-handoff.md:3` | Low | "Real authenticated extraction remains unverified." contradicts `docs/openai-demo-provider.md:23` and the final QA record in the same diff. | Update the `production-setup.md` banner. Leave the handoff spec as a dated snapshot, or label it as one. |
| F4 | SA7 / test gap | `src/app/api/jobs/[id]/extract-requirements/route.ts:28-29` | Low | `return fail(429, "ai_unavailable", "The demo AI request limit has been reached.");` has no route test. Only the resume route is covered. | Partner B: add a route test mirroring `resume-import.test.ts:96-114` (Partner B-owned feature, already recorded as a follow-up). |
| F5 | SA6 / exposure (info) | `docs/production-setup.md:3` (and 7 other occurrences); `evidence/p3/claude-p/README.md:6`; `evidence/p3/claude-p/stderr.txt:1` | Info | Vercel deployment id `dpl_ED6a…`, `planTier: pro` and a sign-in expiry window are published. They are not secrets and grant no access. | Optional: keep, or reduce to the commit SHA only. |
| F6 | Evidence completeness (info) | `evidence/p3/final-qa/screenshots/01-home-signed-out.png` | Info | The thumbnail shows the pre-fix 5-module home, captured as QA-2 evidence. | Capture a post-merge signed-out home screenshot for the showcase after deployment. |

## Verdict: approve with changes

The code changes are small, static or test-only, and verified: tests pass, the mutation check fails as expected, typecheck and lint are clean, and the secret scan is clean. Screenshots are properly redacted and use fictional data. Before the human review:
- Fix F2 (redact the username) and F3 (stale banner).
- Record a decision on F1, either opt-in selection or corrected security docs. Both partners should make it together with the already-open prompt-injection risk decision.

## Not verified

- GitHub Actions CI, CodeQL and its separate security check for this branch. Nothing has been pushed; the PR draft says remote results are authoritative.
- Real Supabase: RLS, quota migration privileges, `reserve_ai_call` behavior and the actual quota counts (2/30, 2/8 are inferred in the evidence and were not read).
- Live model behavior and the production deployment SHA. I made no network calls and no LLM calls, and the Playwright MCP observations are taken from the evidence as recorded.
- `npm audit` (needs the network; I relied on the recorded output), full `npm test`, E2E and build. I ran only the 3 changed test files, typecheck and lint on the changed files.
- Two-account isolation in the browser and the signup email flow (blocked in the evidence itself).

## Scratch cleanup

- **Created:** `C:\Users\<user>\AppData\Local\Temp\claude\s\502259471210\scratchpad\sec-final-93ef496`, an extracted tree plus a `node_modules` junction to `E:\career-center\node_modules`, and two file-list text files beside it. During the mutation check I modified a file in the scratch copy only and restored it.
- **Removed:** the junction itself, with `(Get-Item …).Delete()`, which reported `LinkType=Junction` then `junction removed: True`. I confirmed `E:\career-center\node_modules\vitest\package.json` still exists, then deleted the scratch tree and the list files.
- **Repo state:** `git status --short` in `E:\career-center` printed nothing (clean).
- **Not touched:** other items already in the scratchpad (`rv32`, `vitest.sec32.config.mts`, `e2e-base-page.txt`) and `C:\Users\<user>\AppData\Local\Temp\sec32`, which still exists. An earlier review left it behind, and `evidence/p3/reviews/pr-32-security-reviewer.md` warns that it may contain a `node_modules` junction to the repo. Remove only the junction, never recursively.

---

_Redaction note (2026-12-15, REVISE of the final-delivery review, S2): the local Windows account name in file paths was replaced with `<user>`. No other text was changed._
