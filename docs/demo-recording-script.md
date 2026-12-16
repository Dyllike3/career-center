# Career Center — recording script (target 8:45–9:15)

**Not a recording.** This is a timed English narration and shot list. Each speaker verifies their own statements. Show the current production origin (https://career-center-xi.vercel.app) only after opening it in a private window. Use fictional data. Keep account credentials, emails, tokens, notifications and original unredacted logs off screen. If signup email fails, use an approved already-confirmed test account and disclose the limitation; do not disable confirmation.

## 0:00–0:40 — Both: problem and architecture

On screen: production home and docs/architecture.md.
Narration: “Career Center helps job seekers build evidence-backed skill profiles and turn them into a practical career plan. Our main principle is that missing evidence does not mean missing ability. We use four states: Demonstrated, Self-reported, Confirmed gap and Unknown. We built a Next.js full-stack application with Supabase authentication, PostgreSQL and row-level security. The diagram shows our UI, server routes, domain logic, repositories and database.”

## 0:40–2:10 — A: auth, profile, interview and projects

On screen: signed-in synthetic account. Add Python, React, Docker and SQL. Attach a fictional project evidence item; demonstrate the status rules. Show pending interview answer, reject or accept, then reload. Link a fictional project to a skill.
Narration: “My feature area connects account authentication to a persistent Career Profile. A Demonstrated skill needs evidence. Removing the last item does not turn that skill into a confirmed gap. The interview generates pending suggestions from unassessed or weakly evidenced skills; acceptance is explicit. Projects give context, but linking one does not automatically change a skill's status. The current production release includes a real OpenAI provider with a bounded demo allowance. Show real extraction only after verifying it with fictional data. If using the local fake-provider path, label it explicitly.”

## 2:10–4:00 — B: jobs, requirements and gap analysis

On screen: create a fictional target job, reload, show saved-job selector. Production now runs the real OpenAI provider. Real extraction was observed on 2026-12-14 ([final QA](../evidence/p3/final-qa/README.md)), and each click uses one lifetime quota slot (8 per account, 30 total, no refund), so click once. Known defect QA-1: real requirement names are phrases ("Experience with React"), so saved-job Gap Analysis shows them as Unknown even when the profile has "React". Either show this honestly, or show the classification with the manual target role. If the provider is unavailable, use the LOCAL, labeled fake provider with a synthetic JD and select only some requirements. Clearly label environment before switching. Use known skills and absent requirements to show classifications.
Narration: “Job Center stores target jobs for the signed-in user. Requirement extraction proposes items; the user selects which ones are saved. In production this calls the real model under a small fixed quota, and it fails closed when the provider or quota is unavailable. [If you use the local fallback, say: This local example uses our deterministic test provider.] Saved-job Gap Analysis matches confirmed requirements against the profile and recalculates from the current data. Missing information stays Unknown, and a confirmed gap requires explicit user evidence.”

## 4:00–5:35 — B: portfolio, planner and tracker

On screen: with a prepared synthetic saved job and requirements, generate proposals, save one, create feasible plan, change task status and reload; add/update application stage. Use production only for flows personally verified; otherwise label LOCAL demo. 
Narration: “Portfolio recommendations reuse the same project source from Partner A's feature. Suggestions are not saved until selection. The planner allocates selected work under a weekly and total capacity, preserving the required effort; it rejects overflow rather than dropping tasks. The application tracker records stages and dates, with user-owned job links. These features complete the workflow from a profile to actions and application progress.”

## 5:35–6:55 — Both: TDD and Claude Code

On screen: actual RED/GREEN/REFACTOR commits (auth 69bb0ef, 1b88bdb, ce43ad7; resume 1fb251f, b8416ae, 687335c; job gap 3e0977d, 2970e49, 44ac106), modular CLAUDE.md, skill iteration, original A T6 and B #11 transcripts, hook self-test and memory evidence.
Narration: “We retained the failing tests before implementation, then the passing and refactor commits where a real refactor happened. Our modular instructions and custom skills define tasks, validation and evidence. Both partners used the feature skill; the second review skill is separately versioned. Hooks guard changes and lint edits. The real Playwright MCP session is captured in the evidence. Earlier development used Claude Code; Codex assisted later work after a usage limit. We do not count Codex execution as Claude skill invocation.”

## 6:55–8:10 — A/B: QA, C.L.E.A.R. and CI

On screen: sanitized QA report, invalid-link finding and regression, independent reviewer/resolution record, [B reviews](https://github.com/Dyllike3/career-center/pull/2), [A-directed AI-assisted review](https://github.com/Dyllike3/career-center/pull/24#pullrequestreview-6344624490), [candidate CI](https://github.com/Dyllike3/career-center/actions/runs/49462848407), [database evidence](https://github.com/Dyllike3/career-center/blob/939a7af52e672c55194a88b07d563a379c2118a0/evidence/p3/deploy/integration-db-verification.md).
Narration: “My manual staging test uncovered a login navigation and confirmation-link issue. A Claude Code browser session, directed by me, then recorded 53 passed checks and 13 distinct bugs. We fixed the code issues with regression tests. Independent C.L.E.A.R. review examines Context, Logic, Evidence, Architecture and Risk; it does not replace the partner's own approval. The latest main CI passed 749 tests and 30 browser cases with 94.91 percent line coverage. Eight real database RLS test groups passed. We kept failed runs and repaired their causes, rather than weakening the checks.”

## 8:10–9:00 — Both: production and limitations

On screen: [PR #26](https://github.com/Dyllike3/career-center/pull/26), production URL, [release record](../evidence/p3/deploy/production-release-2026-12-14.md), verified main CI.
Narration: “Both feature histories are preserved in main, and Vercel automatically deployed the release. Twenty HTTP checks on the production alias passed through the Vercel connector. That evidence does not prove every signed-in browser flow. The real OpenAI client is deployed, and on December 14 we observed real authenticated extraction in production with fictional data, within a lifetime demo quota. Claude AI PR review was skipped, and fresh signup email and remaining human sign-offs require verification. Update narration from actual QA before recording. We distinguish automated tests, actual deployed QA, and personal reviews so the evidence stays accurate. Thanks for watching.”

## Recording checklist

- Confirm private-window access, signup/email redirect, and synthetic account state before recording. If unavailable, disclose and use local labeled examples.
- Record both partners' own narration and confirm facts; no invented skill invocations, standups or approvals.
- Hide credential fields and use sanitized evidence. Verify final duration 5–10 minutes, readable screen and working public video link.
- Replace the draft Showcase video field with the actual published URL; never claim this script is the recording.
