AI review (not a human review)

# /review-pr V3 summary: `p3/21-final-delivery`

- **Invoked:** `/review-pr main...p3/21-final-delivery` (2026-12-15).
- **Range reviewed:** `origin/main...p3/21-final-delivery`. Head `93ef496`, merge base `9475c2f`, 63 files, +3199/−43.
- **Why not the literal range:** the local `main` ref is stale (`883d62c`), so the literal `main...p3/21-final-delivery` would have covered 693 files, the whole project history. `origin/main` is the branch the PR targets.
- **Reviewers:** named agents `pr-reviewer` and `security-reviewer` (`.claude/agents/`), run in parallel in separate contexts. Each was given only the repository path, the range, the spec location and the target. Their outputs are saved verbatim:
  - [pr-final-delivery-pr-reviewer.md](pr-final-delivery-pr-reviewer.md)
  - [pr-final-delivery-security-reviewer.md](pr-final-delivery-security-reviewer.md)
- **Process caveat:** this skill was run, and this summary written, from the same Claude Code session that wrote the branch. Only the two reviewers had a context separate from the author. `docs/claude-workflow.md` says "the writing session never reviews its own PR", so a review started from a fresh session would be stronger evidence.

## Reviewer output check (Phase 4.0)

| Reviewer | Required first line | Headings | Verdict | Findings table |
| --- | --- | --- | --- | --- |
| pr-reviewer | yes ("AI review (not a human review) …") | C, L, E, A, R all present | Approve with changes | yes (10 rows) |
| security-reviewer | yes ("AI security review (not a human review) …") | SA1–SA8 all present | Approve with changes | yes (F1–F6) |

The security-reviewer's own "Scratch cleanup" section contains the local Windows username in a scratch path. It is kept verbatim as required, and it is one more instance of S2.

## Deduplicated findings

| ID | Source | C.L.E.A.R. | file:line | Severity | Finding | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | pr (#1, L1/R1) + sec (F1) | L / R | `docs/security.md:66`; `docs/openai-demo-provider.md:28`; behaviour at `src/app/resume-import/page.tsx:103` | medium (pr) / medium (sec) | The prompt-injection risk record lists "explicit user selection" as a mitigation and says "The user still has to tick it", but new resume proposals are pre-selected (`selected: !s.alreadyInProfile,`). One click on "Add selected skills to profile" saves a planted Demonstrated claim. The code predates this diff; the inaccurate wording is new in it. | **confirmed**. `sed -n 103p src/app/resume-import/page.tsx` → `selected: !s.alreadyInProfile,`. `sed -n 66p docs/security.md` contains "The user still has to tick it" and "explicit user selection". Job Center is opt-in (`useRequirements.ts:74` `selected: false`). QA README row 20: "Kept 2 of 9". |
| S2 | sec (F2) | R | `evidence/p3/final-delivery/04-coverage.txt:20`, `evidence/p3/reviews/pr-32-pr-reviewer.md:14`, `evidence/p3/reviews/pr-32-security-reviewer.md:11`, `evidence/p3/tdd/final-home-modules/03-validation.txt:35`, `evidence/p3/tdd/final-quota-429-tests/05-validation.txt:34` | low | The local Windows account name appears in 19 added lines of evidence. Elsewhere in the same PR it is redacted as `<user>`. | **confirmed**. `git diff origin/main...p3/21-final-delivery -U0 \| grep '^+' \| grep -c -i 'users.<name>'` → `19`. The same 5 files are listed. Also present in the new security-reviewer file (see the note above). |
| S3 | pr (#2, C1) + sec (F3) | C | `docs/production-setup.md:3`, `:7`, `:13`; `docs/final-execution-handoff.md:3` | low | "Real authenticated extraction remains unverified." and "live authenticated fictional-input smoke remains required." contradict the updated banners and `evidence/p3/final-qa/`. | **confirmed**. `grep -c "remains unverified"` → 1 in each file. Line 13 reads as quoted. The handoff file is a dated spec snapshot, and the security-reviewer suggests labelling it rather than editing it. |
| S4 | pr (#3, C2) | C | `docs/production-setup.md:7` vs `README.md:27` | low | The quota migration fixture is stated as fact in one place and hedged as "reported … not observed by Claude" in the other. | **confirmed**. `sed -n 7p docs/production-setup.md`: "the quota fixture passed". |
| S5 | pr (#4, C3) | C | `docs/demo-recording-script.md:38` | low | The closing narration says "authenticated extraction was still pending verification at this draft". | **confirmed**. `sed -n 38p`. |
| S6 | pr (#6, E2) + sec (F4) | E | `src/app/api/jobs/[id]/extract-requirements/route.ts:28-29`; `docs/prs/pr-final-delivery.md:22` | low | The jobs-route 429 branch has no route test (Partner B-owned, deferred). The PR checklist line "quota 429 path tested" is unqualified. | **confirmed**. `grep -n 429 docs/prs/pr-final-delivery.md` → line 22 "quota 429 path tested". Line 11 does qualify it as "the provider class and the resume route". |
| S7 | pr (#5, E1) | E | `src/app/page.test.tsx:29-40` | low | `NAV_ORDER` is a hand copy of `NAV_LINKS`, so nav drift is not caught. | not re-checked (low; static claim) |
| S8 | pr (#7, E3) | E | `evidence/p3/final-delivery/README.md` | low | Gates ran at `adf036f`; head `93ef496` is docs and evidence only. | not re-checked (low). The reviewer quotes `git show --stat 93ef496` with no `src/`. |
| S9 | pr (#8, E4) | E | `scripts/format-check-changed.mjs` | info | Exits 1 silently on Windows. Out of scope. | already recorded in `evidence/p3/final-delivery/README.md` |
| S10 | pr (#9, E5) | E | `evidence/p3/tdd/final-home-modules/` | info | The REFACTOR commit is formatting only, and the evidence file is named `03-validation.txt` rather than `03-refactor.txt`. | not re-checked (info) |
| S11 | pr (#10) | C | `docs/architecture.md:1-3`, `docs/security.md:1`, `:74` | info, pre-existing | The "PR #24 not security-green" and "remote clearance pending" banners contradict README. These lines are not in this diff. | not re-checked (outside the diff) |
| S12 | sec (F5) | R | `docs/production-setup.md:3` and others; `evidence/p3/claude-p/README.md:6`; `evidence/p3/claude-p/stderr.txt:1` | info | Deployment id, `planTier: pro` and a sign-in expiry window are published. They are not secrets. | not re-checked (info) |
| S13 | sec (F6) | E | `evidence/p3/final-qa/screenshots/01-home-signed-out.png` | info | The thumbnail shows the pre-fix 5-module home. A post-deploy retake is needed. | already listed in `docs/showcase-submission-template.md` |
| S14 | pr (Checks) | E | 6 changed Markdown files | info | `prettier --check` flags 6 Markdown files. Markdown is outside the project's format gate (`format-check-changed.mjs` only matches code, JSON, YAML and CSS extensions), so this is not a gate failure. | not re-checked (info) |

**No contradictions between the reviewers.** Both rated the overlapping finding (S1) medium, and both found S3 and S6 independently.

## Verdicts

- pr-reviewer: **Approve with changes**
- security-reviewer: **approve with changes**

## Checks the reviewers actually ran (as they reported them)

Both reviewers ran these on a `git archive 93ef496` extraction outside the repo:

- **Vitest**, on the 3 changed test files: 34/34 passed (both reviewers).
- **Secret scanner:** clean (739 tracked files; 52 or 63 changed files).
- **Mutation of the 429 branch** (security-reviewer, scratch copy only): `expected 503 to be 429`, then 13/13 after the restore.
- **`next typegen` + `tsc --noEmit`:** exit 0.
- **ESLint** on the changed code files: exit 0.
- **Prettier**, code files: pass.

Both reported removing their node_modules junctions and scratch trees and leaving `git status` clean.

`C:\Users\<user>\AppData\Local\Temp\sec32` from the PR #32 review run still exists as an extracted tree. When checked on 2026-12-15, its `node_modules` was not a junction (an empty `LinkType`). It is outside the repo, and this run did not touch it.

## Approvals or decisions reported as "not recorded"

- **S1:** the prompt-injection risk decision is recorded in `docs/security.md:66` as "Open; no risk decision recorded". That is accurate: no decision exists in the repo or in the conversation. It is a real open decision for both partners, not a documentation gap.

## Not verifiable offline (not passes)

- GitHub Actions CI, CodeQL, the separate CodeQL security check and Gitleaks for this head. Nothing has been pushed.
- Real Supabase: RLS, quota privileges, `reserve_ai_call` and the actual quota counts (2/30 and 2/8 are inferred in the evidence and were not read from the database).
- The production deployment SHA and id, and live model behaviour. The Playwright MCP session and the 2 real OpenAI extractions are checked only for internal consistency of the evidence.
- `npm audit` (it needs the network), plus the full Vitest suite, E2E and build at `93ef496`. The reviewers ran targeted checks only, and the recorded gates are at `adf036f`.
- Two-account browser isolation and signup email delivery (blocked in the QA evidence itself).

## Still required

- **REVISE:** each finding gets *fixed*, *accepted* or *deferred*, with a reason, in `pr-final-delivery-resolutions.md`.
- **HUMAN REVIEW:** Partner B's C.L.E.A.R. review. This AI review does not replace it.
