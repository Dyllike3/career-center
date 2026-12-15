Fixes #35. Follow-up to #34, based on its `f777de3` head (`p3/21-final-delivery`).

JD proposals such as `Experience with React` previously saved that entire phrase, so exact profile matching could not recognize `React`. The prompt now requests concise, individually grounded names with qualifications preserved in source quotes. Recognized experience/proficiency wrappers require explicit user correction before acceptance. Genuine multiword skills and exact matching remain intact; no fuzzy matching or automatic confirmation is added.

Existing saved requirements have an explicit **Correct name** action. It adds a separately confirmed, quoted requirement through the existing acceptance route. The original id/name/importance/quote stays unchanged until the user separately removes it. No production rewrite, migration or paid re-extraction runs.

## Acceptance and regression evidence

- [x] Prompt examples cover React and TypeScript; quotes preserve original experience wording.
- [x] Phrase proposals remain unchanged/unselected until reviewed; edited names/quotes are validated.
- [x] Multiword names remain intact; absent skills stay Unknown; Java/JavaScript and React/React Native do not gain false matches.
- [x] Existing phrase corrections preserve old data; cancel/errors preserve input; duplicates/limits and account isolation use existing service/repository behavior.
- [x] Partner A's navigation guards, opt-in Resume proposals, OpenAI transport and quota controls preserved from #34.
- [x] Genuine RED `1b71425` → GREEN `60e897b` → REFACTOR `53c9284` commits retained.

Targeted: 116 tests and the QA-1 Chromium E2E passed. Complete final validation and coverage: see `evidence/p3/issue-35/README.md` and raw outputs. The original concurrent coverage timeout is retained; no test was skipped or timeout/gate weakened.

## Security and limitations

Session-derived identity, ownership, quota and RLS design remain unchanged. No new endpoints, dependencies, shared entity fields, applied SQL changes or provider calls. Source quotes supplied to acceptance are revalidated by the server. The correction UI additionally requires a grounded name and quote; preexisting direct manual API acceptance without a quote remains supported. Verbatim grounding proves text presence, not truth or satisfaction of every experience qualification. Recognized phrase wrappers are a conservative check, not a universal semantic classifier.

Existing per-job limits can reject a correction until space is available. The original remains intact; no automatic deletion occurs. Existing deletion concurrency limitations are disclosed in the independent review. Real OpenAI output after this prompt change, live Supabase and deployed production behavior were not tested. Remote CI, Dependency Review and the separate CodeQL security check must pass after publication; they are not claimed passed for this branch.

## Review and AI disclosure

Independent Codex reviewer context used C.L.E.A.R.; no blocking introduced findings. Full review and writer resolutions: `evidence/p3/issue-35/review.md`. Reviewer inspected writer evidence; did not rerun tests. This is not a human review.

Earlier feature implementation and #34 work: Claude Code/Partner A. Issue #35 implementation, tests and technical evidence: OpenAI Codex. Codex execution is not Claude Code skill usage. No AI contribution percentage is invented.

**Partner A human C.L.E.A.R. review: pending.** Shared API documentation wording also needs both partners' review. No approval, merge, push or production verification is implied.

## Stack coordination

Initial base/head: `p3/21-final-delivery` ← `p3/35-jd-skill-names`. Keep #34's history. If #34 merges preserving `f777de3` ancestry, retarget this follow-up to `main` after checking the current diff; do not remerge old stacked PRs or squash the RED/GREEN history. If #34 advances, inspect/reconcile its changes before merging this follow-up.
