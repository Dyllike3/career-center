> **Security correction (2026-12-14):** CodeQL analysis completed successfully, but the separate [CodeQL security check 151541399257](https://github.com/Dyllike3/career-center/runs/151541399257) failed with a high-severity `js/incomplete-sanitization` finding in `e2e/helpers.ts`. PR #24 is **not security-green**. The finding must be fixed and the separate security check rerun successfully; workflow success alone is insufficient. Historical success snapshots below describe workflow execution, not absence of security alerts.

# Draft paired technical blog: Career advice grounded in evidence

**Unpublished editorial draft for both partners to edit and approve.** Author names, personal experiences, contribution percentages, publication URL and live app URL must be supplied by the humans. This text describes repository facts, not a claimed conversation or reflection.

Career Center models a distinction that career tools can easily lose: missing evidence is not missing ability. A user may have demonstrated a skill, report it without evidence, explicitly confirm a gap, or simply not have assessed it yet. Those four states inform the product from profile editing through job analysis and planning.

The application uses Next.js 16 and React with strict TypeScript. Pure validators and domain calculations live under `src/lib`; authenticated routes call services and interchangeable memory/Supabase repositories. Memory and deterministic fake-model implementations support local tests. Production refuses the fake/test backend. Supabase persistence, SQL policies and RPCs are implemented, but live database and deployment verification remain pending at this draft's date.

## Building a connected workflow

Partner A's areas include authentication, profile/evidence, resume proposals, deterministic Interview, and Experiences/Projects. Partner B's areas include saved target jobs, confirmed JD requirements, saved-job Gap Analysis, Portfolio recommendations, time-budgeted plans, Applications, CI and review tooling. The integration connects Portfolio directly to A's authenticated project service rather than maintaining a parallel project source.

User confirmation is a domain rule, not a cosmetic checkbox. Extraction generates proposals and does not save them automatically. Grounded quotes support Demonstrated proposals; AI cannot infer Confirmed gap. Portfolio generation is also separate from selection and persistence, and stale suggestions are rejected. Planner preserves requested effort and rejects capacity overflow. Application records remain scoped to their authenticated owner.

## AI-assisted development with an auditable history

Original Claude Code evidence includes modular `CLAUDE.md` imports, auto-memory recall, the user-invoked A T6 and B #11 feature skill runs, hooks, and Playwright MCP checks. The repository defines `/implement-feature` and `/review-pr` V3. A definition, a reviewer simulation and a real invocation are different evidence categories; this article must not blur them. Fresh `/review-pr` invocation and custom-agent registration remain items to verify if required by the course.

Claude Code implemented the earlier work. OpenAI Codex took over after the reported usage limit during local task #12, preserving its RED commit and unfinished implementation rather than restarting it. Codex completed subsequent work and integration with separate AI review contexts. Codex execution is not Claude Code skill use, and neither tool can supply the humans' personal reflections or contribution estimates.

## Tests, review and integration

Genuine RED/GREEN/REFACTOR histories are retained for auth, resume import and multiple B features. The evidence also admits exceptions: A's Experience/Projects third commit adds tests rather than refactoring production code, and Release Readiness has no claimed refactor commit. This distinction makes the history useful to a reviewer.

The integrated candidate at `7caa91851f64ceeda48b951a4345bd965f2cbec9` passed 647 local tests, 22 parallel browser tests and measured 94.47% line coverage. Earlier E2E failures remain in evidence. Captured login latency motivated explicit HTTP acknowledgement/navigation waits before unchanged assertions, without retries or timeout inflation. Remaining dev-server aborted-connection logging is documented.

Independent C.L.E.A.R. reviews cover Context, Logic, Evidence, Architecture and Risk. Findings and writer resolutions are linked in the PRs. Partner B subsequently submitted genuine C.L.E.A.R. comments and formal manual approvals on all seven A PRs, matching their current heads. Partner A's reciprocal review of B PRs #16–#24 is pending. AI reviews do not stand in for either partner.

## Security gates and remaining release work

[Integration PR #24](https://github.com/Dyllike3/career-center/pull/24) has successful CI and CodeQL results. Dependency Review, npm audit, full-history Gitleaks, coverage, E2E and production build passed. PR #22's initial Dependency Review HTTP 403 failure is preserved; its second CI attempt succeeded. AI PR Review was skipped, not passed. This draft does not infer that a paid service or particular administrative setting was enabled.

A green build is not a live production system. Before release, the team must apply seven migrations, execute eight RLS test scripts, validate two-user auth/persistence and RPC behavior, deploy a preview from `p3/ab-integration`, and verify production after a separately authorized merge. The real model client is currently a fail-closed stub; simply adding a key will not enable extraction. Real-provider integration needs explicit dependency/cost approval, quotas, timeouts and review of the planted-quote prompt-injection limitation.

The reproducible artifacts are [the repository](https://github.com/Dyllike3/career-center), [integration evidence](https://github.com/Dyllike3/career-center/tree/7caa91851f64ceeda48b951a4345bd965f2cbec9/evidence/p3/ab-integration), and the [successful integrated CI run](https://github.com/Dyllike3/career-center/actions/runs/49256894337). Our submission should let a reader distinguish implemented code, executed checks and work still requiring human judgement.

## Authors' publication checklist

- [ ] Both authors review/edit this draft and add their own genuine observations; do not invent meetings or personal reactions.
- [ ] Confirm scope, attribution and current release status; add a verified deployed URL only when available.
- [ ] Resolve course-required live AI and skipped AI-review scope honestly.
- [ ] Publish jointly, verify public access, and put the actual blog URL in README/showcase.
- [ ] Do not submit this draft as either person's separate 500-word reflection.
