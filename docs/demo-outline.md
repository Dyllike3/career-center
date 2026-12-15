> **Security correction (2026-12-14):** CodeQL analysis completed successfully, but the separate [CodeQL security check 151541399257](https://github.com/Dyllike3/career-center/runs/151541399257) failed with a high-severity `js/incomplete-sanitization` finding in `e2e/helpers.ts`. PR #24 is **not security-green**. The finding must be fixed and the separate security check rerun successfully; workflow success alone is insufficient. Historical success snapshots below describe workflow execution, not absence of security alerts.

# Paired demo and Partner B recording outline — draft

Target **9 minutes**, within the 5–10 minute requirement. This is a script, not a recording or claim of execution. Both partners verify their own statements before recording. Use only synthetic data and never show credentials, token links or real resumes. If the app is local, label “local memory backend / fake extraction”; do not present it as production. A deployed AI-unavailable response is not a working live-model demo.

| Time | Speaker | Demonstration and exact point |
| --- | --- | --- |
| 0:00–0:35 | Both | Problem: missing evidence is not missing ability. Show four statuses and architecture diagram. State actual environment/commit on screen. |
| 0:35–1:40 | A | Auth/profile: Unknown skill, evidence, explicit status; removing last evidence never infers a gap. Resume proposals require selection. Deployed stub returns unavailable; local fake extraction must be labeled. |
| 1:40–2:30 | A | Interview pending proposal survives reload; Accept applies, Reject does not. Experience/project links supply context without changing skill status. |
| 2:30–3:10 | B | Job Center: create synthetic Platform Engineer role, edit description, reload. Explain saved requirements versus transient extraction proposals. In local fake demo generate requirements, select only React, save; GraphQL remains unsaved. On deployment show honest 503/no mutation if provider unavailable. |
| 3:10–3:50 | B | Saved-job Gap Analysis: use Demonstrated TypeScript, Self-reported React, explicitly Confirmed-gap Docker and absent GraphQL. Show status/counts and clarification for Unknown. Edit profile and recompute; no missing-evidence→gap inference. |
| 3:50–4:30 | B | Portfolio: create/use A's project, select target job and generate grounded improvement/clarification/practice suggestions. Generation does not save. Select one, save and reload. Explain canonical project source and stale-proposal rejection. |
| 4:30–5:10 | B | Planner: choose saved recommendations, hours/week and weeks; preserve total effort and show feasible weekly allocation. Change one task's status, reload. Show over-capacity validation without dropping work silently. |
| 5:10–5:40 | B | Applications: add linked owned job, stage/date/notes; edit stage, filter and reload. Show second user cannot see first user's records if actually verified. |
| 5:40–6:35 | Both | Actual TDD: show auth `69bb0ef→1b88bdb→ce43ad7`, resume `1fb251f→b8416ae→687335c` and B gap RED `3e0977d` plus actual GREEN/refactor hashes from its PR/evidence. Do not claim T7's tests-only third commit or T8's absent refactor as full cycles. |
| 6:35–7:25 | A/B | Claude modular imports, real auto-memory recall, A `/implement-feature T6` and B #11 original transcripts, hook and Playwright MCP evidence. `/review-pr` V3 definition/simulation is not a fresh invocation; label that limitation unless genuine evidence is added. Worktrees existed; do not claim simultaneous work without proof. |
| 7:25–8:15 | B | PR #24 and real CI/CodeQL green; AI PR Review skipped. Show independent writer/reviewer resolution record and B's actual manual C.L.E.A.R./approval links on A PRs. A's B reviews remain pending until genuinely completed. |
| 8:15–9:00 | Both | Honest limitations, actual public URL if verified, AI cost/security decisions, next steps and contribution attribution. Earlier work Claude Code; Codex takeover after usage limit; no invented percentages. |

## Recording acceptance checklist

- [ ] Rehearse the exact seeded data so UI status matches narration; do not edit footage to imply tests/services ran when they did not.
- [ ] Both record their own feature explanations and confirm attribution. A/B handoffs may be edited together honestly.
- [ ] Verify environment/SHA, two-user live behavior and public URL before claiming them. Label all local-only sections.
- [ ] Hide notifications, cookies, secrets, account inboxes and personal machine paths where practical.
- [ ] Verify 5–10 minute duration, readable captions, working video URL and thumbnail.
- [ ] Both approve final factual wording; add final video URL to showcase only after publication.

Evidence navigation: [integration report](ab-integration-report.md), [remote/human reviews](../evidence/p3/submission-readiness/README.md), [original skill evidence](../evidence/p3/skills/), [TDD index](../evidence/p3/README.md). No demo has been recorded by creating this outline.
