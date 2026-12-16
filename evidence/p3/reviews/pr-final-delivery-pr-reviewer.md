AI review (not a human review) of branch `p3/21-final-delivery` (head `93ef496`, range `origin/main...93ef496`, merge base `9475c2f`) by pr-reviewer

Scope: 63 files, +3199/−43. The code changes are `src/app/page.tsx`, `src/app/page.test.tsx`, `src/server/llm/openai.test.ts` and `src/app/api/resume-import/resume-import.test.ts`. Everything else is docs, evidence and 11 PNG screenshots. I read CLAUDE.md and its imported modules, the spec `docs/final-execution-handoff.md`, the PR draft `docs/prs/pr-final-delivery.md`, the full diff, and the code around it (`src/app/AppHeader.tsx`, `src/app/api/resume-import/extract/route.ts`, `src/server/llm/errors.ts`, `src/app/resume-import/page.tsx`, `src/app/jobs/useRequirements.ts`). I also read the evidence files the docs link to.

## Checks I ran (real output)

I extracted the head into a scratch directory with `git archive 93ef496 | tar -x -C <scratchpad>/rv93ef496`.

- **Prettier on the 4 changed code files and 6 changed docs**, using the repo's `node_modules/prettier/bin/prettier.cjs --check`. The 4 code files pass. The 6 Markdown files fail:
  ```
  [warn] docs/final-execution-handoff.md
  [warn] docs/prs/pr-final-delivery.md
  [warn] README.md
  [warn] docs/p3-checklist.md
  [warn] docs/security.md
  [warn] docs/architecture.md
  [warn] Code style issues found in 6 files.
  ```
  This is not a gate failure. The project's gate `scripts/format-check-changed.mjs` only checks `/\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs|json|yml|yaml|css)$/`, so Markdown is out of its scope. For information only.
- **Secret scanner on the 52 changed non-PNG files** (in the scratch dir): `secret-scan: 52 file(s) clean`, exit=0.
- **`node scripts/scan-secrets.mjs --tracked`** in the repo, which is a read-only scan; HEAD is `93ef496` and the tree is clean: `secret-scan: 739 file(s) clean`, exit=0.
- **Targeted Vitest** in the scratch dir, through a temporary `node_modules` junction, with `--no-cache --no-fsModuleCache` so no cache was written into the repo:
  ```
  Test Files  3 passed (3)
       Tests  34 passed (34)
  ```
  (`src/app/page.test.tsx`, `src/server/llm/openai.test.ts`, `src/app/api/resume-import/resume-import.test.ts`)
- **Cleanup:** I removed the junction with `cmd /c rmdir` first, then confirmed the repo's `node_modules` was intact (339 entries). I then deleted the scratch extraction `rv93ef496`. `git status --short` in the repo is empty afterwards. I did not touch other items in the scratchpad from earlier sessions. I made no network calls and installed nothing.

---

## C - Context

- **Layers.** `page.tsx` is a static server component that imports only `next/link` and CSS. The two test-only commits change no production code. The commit diff shows only test files in `9772037`, and `evidence/p3/tdd/final-quota-429-tests/04-restored.txt` reports an empty production diff. Layering is respected.
- **Ownership.** The home page is Partner A's app shell. It now links to four Partner B pages (`/jobs`, `/portfolio`, `/planner`, `/applications`) without modifying them. I checked each summary against the page's own intro text:
  - Planner: `Planner.tsx:111` "Large tasks are split across weeks"
  - Portfolio: `Portfolio.tsx:94` "Unknown means not enough information, not a gap"
  - Job Center: `RequirementsPanel.tsx:79` "These are not saved until you select them and choose Save"

  All are consistent. The Partner B jobs-route 429 test was correctly left to B: the quota-tests README says it "was intentionally not written here; Partner B should add it."
- **Shared contracts.** `docs/api-contracts.md` and `docs/database-schema.md` are edited. The PR draft flags both for Partner B's review ("check the shared-contract doc edits (`api-contracts.md`, `database-schema.md`)"). `src/lib/contracts.ts` is unchanged. This was disclosed correctly.
- **C1 (low) – stale status banner contradicts the other banners.** `docs/production-setup.md:3` still says "Real authenticated extraction remains unverified." The same diff updates the equivalent banners in `README.md`, `docs/p3-checklist.md`, `docs/openai-demo-provider.md` and `docs/final-submission-handoff.md` to say "real authenticated extraction was observed in production". More stale text in the same file:
  - `docs/production-setup.md:13`: "- [x] OpenAI demo provider implemented and deployed; live authenticated fictional-input smoke remains required."
  - `docs/production-setup.md:7`: "... authenticated live matrix, real AI and genuine review confirmations remain outstanding."

  Fix: apply the same "Update (same day, later)" sentence used in the other banners, and change line 13 to point to `evidence/p3/final-qa/`.
- **C2 (low) – the same quota migration is described with different confidence.**
  - `docs/production-setup.md:7` states as fact: "private AI quota migration applied; eight original RLS test groups and the quota fixture passed."
  - `README.md:27` hedges the same fact: "the ninth (`ai_demo_quota`) has a reported live fixture check ... not observed by Claude".

  Fix: use the README's hedged wording in `production-setup.md`.
- **C3 (low) – stale demo narration.** `docs/demo-recording-script.md:38` says "The real OpenAI client is deployed; authenticated extraction was still pending verification at this draft." This contradicts the same file's job-center section in this diff ("Real extraction was observed on 2026-12-14"). The line does carry a self-note ("Update narration from actual QA before recording"), so the risk is limited. Fix: update the sentence now.
- **Untrusted-input note (informational, not a defect).** `docs/final-execution-handoff.md` is written as directives to an agent, for example "Complete every unblocked step without stopping for plan-only confirmations." I treated it as a spec only. It contains nothing aimed at the reviewer, and nothing in it overrides the CLAUDE.md approval rules (it also says "honor push hook").
- **Pre-existing, outside this diff (not counted).** The banners at the top of `docs/architecture.md` and `docs/security.md` still say "PR #24 is **not security-green**". `docs/security.md` also still has "Local CodeQL remediation, remote clearance pending". `README.md` meanwhile says "The CodeQL finding was fixed and the separate candidate security check passed." The diff touches both files but not these lines. Worth a follow-up docs pass.

## L - Logic

- **Home module list (`src/app/page.tsx:23-57`).** It now has 9 entries in the same order as `NAV_LINKS` (`AppHeader.tsx:7-17`: profile, experience, resume-import, jobs, interview, gap-analysis, portfolio, planner, applications). The Portfolio summary keeps the domain rule: "where unknown means not enough information, not a gap." No summary implies `confirmed-gap` from absence of data. This is correct.
- **429 route test (`resume-import.test.ts:96-114`).** It matches the route. `extract/route.ts:28-29` maps `LlmQuotaExceededError` to `fail(429, "ai_unavailable", "The demo AI request limit has been reached.")` before the parent-class branch at line 31, which logs `error.message` and returns 503. The test's planted `error.message` plus `expect(JSON.stringify(errorLog.mock.calls)).not.toMatch(/upstream-detail/)` therefore separates the two branches correctly.
- **Provider test (`openai.test.ts:148-150`).** It now asserts the subclass. `errors.ts:4` (`class LlmQuotaExceededError extends LlmUnavailableError`) is why the old parent-class assertion was too weak. This is correct.
- **L1 (medium) – the security risk record states a mitigation the resume UI does not provide.** The diff adds to `docs/security.md:66`: "Current mitigations: proposals only, verbatim-quote check, **explicit user selection**, lifetime quota." The same row keeps "The user still has to tick it". But resume proposals are **pre-selected**. `src/app/resume-import/page.tsx:103`:
  ```
          selected: !s.alreadyInProfile,
  ```
  QA screenshot `evidence/p3/final-qa/screenshots/08-resume-real-openai-proposals-unsaved.png` shows all 9 real-AI proposals already checked. For example, "Add PostgreSQL", Demonstrated, with a quote about Python scripts, is pre-ticked. So a planted, verbatim-quoted Demonstrated claim is saved if the user just clicks "Add selected skills to profile". The user does not have to tick it. They have to notice it and untick it.

  The Job Center works the other way. `src/app/jobs/useRequirements.ts:74` uses `selected: false`, which is opt-in. The diff's `docs/openai-demo-provider.md:28` ("Nothing was saved until 2 were selected") describes the run as opt-in too, although the QA README row 20 says "Kept 2 of 9", which implies unticking 7.

  The save still needs an explicit button press, so this does not break the CLAUDE.md "explicit confirmation" rule. It does overstate the mitigation in the very record the partners will use to make the open prompt-injection risk decision.

  Fix: correct `security.md:66` and `openai-demo-provider.md:28` to "proposals are pre-selected; the user must click Add and can untick". Then record whether Partner A wants opt-in selection for Demonstrated proposals, as a separate, test-first change. The behavior itself predates this diff; the inaccurate doc text is new here.
- I checked each PR-draft acceptance item against the evidence:
  - The single-account matrix (27 rows) and 2 of 4 extractions match `evidence/p3/final-qa/README.md`.
  - The two blocked items are honestly unchecked.
  - "Home module list fixed test-first" matches the commits `668d700` → `2bd40ac` → `2b13b66`.
  - "Quota 429 path tested" is true for the resume route and the provider only, not for the jobs route (see E2).

## E - Evidence

- **TDD order (home modules).**
  - RED `668d700` at 21:53:08 changes only the test and `01-red.txt`.
  - GREEN `2bd40ac` at 21:53:43 changes only `page.tsx` and `02-green.txt`.
  - REFACTOR `2b13b66` at 21:53:53 changes only formatting.

  The RED fails for the intended reason. `01-red.txt:15`: `Unable to find an accessible element with the role "heading" and name "Job Center"`, and line 1019: `expected [...] to have a length of 9 but got 5`. GREEN: `Tests  9 passed (9)`.
- **Quota tests.** These are honestly labeled "There is no RED step", because the behavior already existed. They are backed by recorded mutation runs instead:
  - `02-mutation-provider.txt:24`: `× ... does not contact OpenAI when no quota reservation is available`
  - The README quotes `03-mutation-route.txt` as "expected 503 to be 429".
- **Mutation probes on the key tests (static reasoning; I did not mutate files):**
  1. `page.test.tsx` "lists all nine modules in main navigation order". If you drop the Portfolio entry or swap Jobs and Interview in `modules`, the test fails on `toHaveLength(9)` or on `toEqual(NAV_ORDER)`. **Caught.** If someone instead adds a module to `NAV_LINKS` in AppHeader without touching the home page, it is **not caught**, because `NAV_ORDER` is a hand-copied literal (see E1).
  2. `resume-import.test.ts` "demo quota exhausted → 429". If you delete the quota branch in `extract/route.ts:28-30`, the error falls through to 503 and the parent-class branch logs the planted message. **Caught** (status assertion, and confirmed by the author's `03-mutation-route.txt`).
  3. `openai.test.ts` quota test. If `openai.ts:53` throws `new LlmUnavailableError(...)` instead, `toBeInstanceOf(LlmQuotaExceededError)` fails. **Caught** (confirmed by `02-mutation-provider.txt:24`).
- **E1 (low) – the navigation order is copied, not shared.** `src/app/page.test.tsx:29-40` hard-codes `const NAV_ORDER = [...]` with the comment "Same order as NAV_LINKS in src/app/AppHeader.tsx". The test guards the home page against itself, not against nav drift. Importing `NAV_LINKS` would pull in the async server component's module graph, so the copy is defensible. Fix (optional): move `NAV_LINKS` into a small plain module that both files import, or accept and keep the comment.
- **E2 (low) – the jobs route's 429 mapping is still untested.** `src/app/api/jobs/[id]/extract-requirements/route.ts:28-29` has the same 429 mapping. `grep -rln "429" src --include=*.test.*` lists no jobs-route test that asserts 429. This was disclosed and deferred to Partner B (quota-tests README "Follow-up for Partner B"). It is not a defect of this PR, but the PR checklist line "quota 429 path tested" should say "resume route only".
- **E3 (low) – the gate evidence is for `adf036f`, not the head.** All gates in `evidence/p3/final-delivery/` were run at `adf036f` (`README.md`: "`p3/21-final-delivery` @ `adf036f`"). The head `93ef496` adds docs and evidence only; `git show --stat 93ef496` lists no `src/` files. The evidence still applies to the code, so this is acceptable. The PR draft states it correctly ("local Windows, `adf036f`").
- **I checked the docs' numbers against their evidence files. All match:**

  | Claim | Evidence |
  | --- | --- |
  | Vitest 751/755 | `04-coverage.txt:69`: `Tests  4 failed \| 751 passed (755)` |
  | 746/746 and 94.95% lines | `04b-coverage-excl-cli.txt:8` and `:27`: `All files \| 92.92 \| 87.11 \| 94.56 \| 94.95` |
  | E2E 29/30 | `05-e2e.txt`: `1 failed ... 29 passed (20.5s)` |
  | The failing spec passes alone | `05b`: `1 passed (6.8s)` |
  | Secret scan, 725 files | `07-secrets.txt`: `secret-scan: 725 file(s) clean` |
  | `npm audit`, 0 vulnerabilities | `08-audit.txt`: `found 0 vulnerabilities` |

  The worktree timeline in `evidence/p3/worktrees/2026-12-14-final-parallel.md` matches `git log --date=iso` exactly: 21:53:08, 21:53:43, 21:53:53 on branch 21a; 21:54:14 and 21:54:36 on branch 21b; 21:56:40.
- **E4 (info) – the format gate script fails on Windows, and the evidence hides it.** `evidence/p3/final-delivery/01-format-changed.txt` shows `format-check: 4 changed file(s) against origin/main` / `exit=1` with no diagnostic. The cause is `execFileSync("npx", ...)` without a shell, plus `catch { process.exit(1); }`, which swallows the error (`scripts/format-check-changed.mjs`). The direct Prettier run (`01b`) passed, and I reproduced that pass. The script problem is out of scope here; record it as a follow-up.
- **E5 (info) – the "REFACTOR" step only reformats.** The "REFACTOR" commit `2b13b66` only reformats test lines, including the pre-existing h1 assertion. The TDD README labels it honestly as "formatting only". `docs/testing.md` asks for a `03-refactor.txt`; this folder has `03-validation.txt` instead. Minor naming deviation.

## A - Architecture

- No new dependencies. `package.json` and `package-lock.json` are not in the diff, and `00-npm-ci.txt` shows only a lockfile install.
- The new route test follows the existing pattern in its file (`setLlmClientForTests`, `DEV_SESSION_COOKIE`, `getMemoryProfileRepository`, `resetMemoryBackend`).
- The home page reuses the existing `modules` array and markup (`<ul aria-label="Modules">`, `<h2><Link>`). No new components.
- New architecture decision D8 (`docs/architecture.md:137`) records the `fetch`-not-SDK deviation retroactively, as the PR #32 review asked (S4).
- No architecture findings beyond E1.

## R - Risk

- SA1, SA2, SA3, SA5 and SA8 are not affected: no new data access, routes or dependencies.
- SA6: both secret scans are clean (quoted above). `evidence/p3/claude-p/README.md` says "Email, org IDs and token values were not recorded", and the two files I read (`run-meta.txt`, `stderr.txt`) contain no token. I viewed screenshots 01 and 08. The account label reads "qa-account-A (redacted)", and the resume text is fictional ("Example Corp (fictional)"). I did not open screenshots 02–07 or 09–11.
- SA7: the new test strengthens this criterion. It asserts that the planted upstream detail is absent from both the response body and `console.error`.
- **R1 (medium, same root cause as L1).** The open prompt-injection item is the one live-provider risk the partners still have to decide. The diff now lists "explicit user selection" as a current mitigation, while resume proposals are opt-out (`resume-import/page.tsx:103`). A decision based on this text would underestimate the risk. Fix as in L1.
- **UI-state checklist for `src/app/page.tsx`.** This is a static page with links only: no fetch, form, mutation or client state.

  | Action or state | Outcome | Covering test |
  | --- | --- | --- |
  | Double activation | Plain navigation; nothing to duplicate | n/a |
  | 401 / 404 / 500 | No server call on this page. The target pages' own 401 and redirect behavior is outside the diff | n/a |
  | Stale data, retry | No data | n/a |
  | Keyboard focus | Real `<a>` inside `<h2>`, so naturally focusable | No test of tab order |
  | Screen reader | List labeled "Modules", headings level 2 | Covered by `getByRole("list", { name: "Modules" })` and `getByRole("heading", { level: 2, name })` |

  One note: when signed in, the header nav (`AppHeader.tsx:42-45`) and the home list both expose links with the same accessible names ("Job Center", "Portfolio", "Planner", "Applications"). They sit in different landmarks, so this is acceptable for assistive tech. No unit test renders both together. The author's E2E locator check (`final-home-modules/README.md`, "E2E locator check") states that no spec uses an unscoped locator with those names on `/`. I did not re-verify that across `e2e/`.

---

## Verdict

**Approve with changes.** The code changes are small, correct, test-first or mutation-checked, and verified by my local run (34/34). The evidence numbers match their raw files. Before the human review, fix the one medium issue (L1/R1: inaccurate mitigation text in the security risk record and the provider doc) and the stale `production-setup.md` lines (C1).

## Findings

| # | Heading | file:line | Severity | Finding | Suggested fix |
| --- | --- | --- | --- | --- | --- |
| 1 | L / R | docs/security.md:66; docs/openai-demo-provider.md:28 | medium | Lists "explicit user selection" as a mitigation and says "The user still has to tick it", but resume proposals are pre-selected (`src/app/resume-import/page.tsx:103` `selected: !s.alreadyInProfile`; screenshot 08 shows all 9 checked). A planted Demonstrated quote is saved by clicking Add without ticking anything. | Correct the wording to "pre-selected; user must click Add and may untick". Record whether to make Demonstrated proposals opt-in (separate test-first change). |
| 2 | C | docs/production-setup.md:3, :7, :13 | low | "Real authenticated extraction remains unverified." / "live authenticated fictional-input smoke remains required." contradict the updated banners in README, checklist and the provider doc. | Apply the same "Update (same day, later)" banner text and point to `evidence/p3/final-qa/`. |
| 3 | C | docs/production-setup.md:7 vs README.md:27 | low | Quota migration stated as fact ("the quota fixture passed") vs hedged ("reported live fixture check ... not observed by Claude"). | Use the hedged wording in both. |
| 4 | C | docs/demo-recording-script.md:38 | low | "authenticated extraction was still pending verification at this draft" is stale. | Update the narration to the observed result. |
| 5 | E | src/app/page.test.tsx:29-40 | low | `NAV_ORDER` is a hand copy of `NAV_LINKS`; nav changes are not caught. | Share a plain `NAV_LINKS` module, or accept and keep the comment. |
| 6 | E | src/app/api/jobs/[id]/extract-requirements/route.ts:28-29 | low | 429 mapping still untested (disclosed and deferred to B). The PR checklist says "quota 429 path tested" without qualification. | Qualify the checklist line as "resume route + provider". B adds the jobs-route test. |
| 7 | E | evidence/p3/final-delivery/README.md:1 | low | Gates ran at `adf036f`, head is `93ef496` (docs and evidence only). | Acceptable. Rely on remote CI at the pushed head. |
| 8 | E | scripts/format-check-changed.mjs (catch → `process.exit(1)`) | info | The gate exits 1 silently on Windows (`01-format-changed.txt`). Out of scope. | Follow-up: `shell: true` on win32 or call the Prettier bin directly, and print the error. |
| 9 | E | evidence/p3/tdd/final-home-modules/ | info | "REFACTOR" is formatting only; `03-refactor.txt` is named `03-validation.txt`. | None required; disclosed in the README. |
| 10 | C | docs/architecture.md:1-3, docs/security.md:1, :74 (pre-existing) | info | Banners still say PR #24 is "not security-green" / "remote clearance pending", while README says it passed. Not changed by this diff. | Separate docs pass. |

## Not verified

- GitHub Actions CI, CodeQL, the separate CodeQL security check and Gitleaks for this head: they need a push and the network.
- Production facts: deployment id `dpl_ED6a6fWxKnLXG8WDgi3UJYp93dxk`, the deployed SHA, live quota counts (the QA README itself says "This session did not read the database"), and the reported live quota-fixture run.
- That the two OpenAI extractions and the Playwright MCP session happened as recorded. I checked only that the evidence is internally consistent, and viewed screenshots 01 and 08.
- That `pr-reviewer` and `security-reviewer` were actually registered agent types in the `/review-pr` run, and that `claude -p` actually ran. I read the evidence files only.
- The full Vitest suite, Playwright E2E, lint, typecheck and build at `93ef496`. I ran only the 3 targeted test files, Prettier and the secret scanner.
- Screenshots 02–07 and 09–11 for redaction.
- Partner B's human review, which is still required and not replaced by this review.
