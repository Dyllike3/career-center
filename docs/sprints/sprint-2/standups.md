# Sprint 2 — Async Standups

Each partner adds **at least three** entries this sprint, written by that
partner. Do not fill in entries for the other partner.

Template (copy for each entry):

```
### YYYY-MM-DD HH:MM PT — Partner A|B
- Yesterday / since last update:
- Today / next:
- Blockers:
- Links (commits, PRs, issues):
```

## Partner A

> **Added 2026-12-15 PT — AI-assisted retrospective progress notes for Partner A (Ruige Wu).** These three summaries reconstruct verified milestones, including Partner A's manual browser observations and AI-assisted work. They were not sent as contemporaneous async standups on the dates shown. No past meeting, partner message, or approval is invented. Partner A should verify the wording and append original dated messages when available.

### Work milestone 1 — December 14 PT: manual staging check and QA fixes

- **Completed / since Sprint 1:** Manually attempted signup and login on staging; the email confirmation led to localhost, and signing in updated the header without navigating away from the login form. Directed Claude Code's Playwright MCP QA: 53 checks passed, 13 distinct bugs (two P1), two checks blocked; four B-owned features were not in that staging build. Authorized test-first fixes to evidence URL validation, account-scoped target role, redirect, signup errors, delete confirmations, rename linkage and accessibility. Independent AI reviews were followed by fixes.
- **Next recorded work:** Re-run the required CI checks, integrate the QA fixes with B's branch, complete deployment settings and verify the integrated application.
- **Blockers at that milestone:** Vercel access protection, Supabase email configuration, unavailable AI provider, Windows symlink errors and a pre-existing intermittent job-gap E2E failure. Local test limitations were documented rather than reported as passes.
- **Evidence:** [QA fixes PR #25](https://github.com/Dyllike3/career-center/pull/25), [sanitized staging QA report](https://github.com/Dyllike3/career-center/blob/089d956d175c872ddb7bdd2629950de99a2a38a2/evidence/p3/deploy/qa/README.md).

### Work milestone 2 — December 14 PT: integrated release and bounded live AI

- **Completed / since prior milestone:** Directed reconciliation of the A/B histories and technical release. Eight real Supabase RLS groups passed; the privilege correction was versioned and tested. The combined release candidate passed 737 tests, 30 E2E cases and 94.98% line coverage. PR #26 merged to main and the production deployment became READY. Authorized the server-only OpenAI demo provider and persistent quota; #32 merged after its own test-first and security checks. Owner configured the secret directly in Vercel. The release proceeded before remaining personal peer sign-offs, as disclosed in #26.
- **Next recorded work:** Use fictional input in a controlled signed-in account to verify live extraction and explicit save/confirmation. Reconcile outstanding peer reviews, document results, and prepare the submission materials.
- **Blockers at that milestone:** Fresh email confirmation was not verified, live browser isolation and real extraction were not yet demonstrated, and the optional CI AI-review action was skipped. A successful SQL/HTTP check is not a complete authenticated browser test.
- **Evidence:** [Release PR #26](https://github.com/Dyllike3/career-center/pull/26), [OpenAI provider PR #32](https://github.com/Dyllike3/career-center/pull/32), [production release evidence](../../../evidence/p3/deploy/production-release-2026-12-14.md).

### Work milestone 3 — December 15 PT: final QA, review workflow and submission follow-up

- **Completed / since prior milestone:** Directed one-account production QA with 27 checks and two authorized real OpenAI extractions (resume and JD, both successful; save still required explicit selection). Reported the JD skill-name matching defect as issue #35 to Partner B. Invoked `/review-pr` V3 with named reviewer/security agents; final-delivery work used overlapping worktrees for the nine-module home list and quota-route tests. Authorized opt-in resume proposals and unsaved-profile navigation guards; limitations are documented. The final candidate is in PR #34, separate from the currently released main. Partner B subsequently opened PR #36 to address #35; that follow-up is not yet claimed deployed or personally approved.
- **Next / remaining work as of this update:** Review/reconcile #34 and #36, verify the deployed outcome, finalize the paired blog and recorded demo, and confirm individual reflections and the actual course submission. Retrieve original standup messages if they exist; otherwise disclose the missing contemporaneous record.
- **Blockers / limits:** Fresh signup email remains unverified; no concurrent browser-isolation claim; prompt-injection risk is reduced, not eliminated. The CI AI-review action is skipped (a local `claude -p` run is separately recorded). No additional paid inference is needed for this documentation.
- **Evidence:** [Final delivery PR #34](https://github.com/Dyllike3/career-center/pull/34), [QA issue #35](https://github.com/Dyllike3/career-center/issues/35), [B's follow-up PR #36](https://github.com/Dyllike3/career-center/pull/36).

## Partner B

<!-- Partner B entries go here (Partner B writes these) -->
