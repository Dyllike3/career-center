# Issue #35 / QA-1 — acceptance criteria (before implementation)

Baseline: PR #34 `f777de3549c7288b8bed3162991a9aa5d60d4e43`, containing main `9475c2f` and Partner A's latest navigation guards, OpenAI transport and quota controls. Local issue branch: p3/35-jd-skill-names. No paid AI or production mutations.

1. Prompt asks for individually grounded concise skill names; React and TypeScript examples omit experience wrappers, while source quotes retain original wording/qualifications. Multiword skills remain intact.
2. Phrase-shaped names remain visible, unchanged and unselected for review, but known experience/proficiency wrappers cannot be accepted until explicitly corrected. No silent canonicalization or fuzzy matching.
3. Explicitly corrected names and source quotes are grounded against the current description before save. Existing acceptance/ownership/duplicate/limit rules remain.
4. Existing phrase requirements have an opt-in correction form using existing acceptance transport; a corrected entry is added only after confirmation. Original entry/id/quote/importance remain until separately removed. Cancel/errors preserve originals; no migration or bulk rewrite.
5. Real-output-shaped React/TypeScript regressions prove canonical exact matches, verbatim qualifications, absent skill Unknown, React Native/React separation and Java/JavaScript false-partial rejection. No changes to skill classification or isolation.
6. UI, route/service and browser regressions verify explicit selection, correction, persistence and foreign-job denial. Full local validation and independent C.L.E.A.R. review recorded. Remote checks/live model/Supabase remain unverified until publication/deployment.

Earlier implementation: Claude Code. This Issue #35 work: OpenAI Codex; not Claude skill usage. Human review pending; no contribution percentage invented.
