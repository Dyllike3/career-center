# Showcase — submission-ready fields (not submitted)

> **Latest verified status (Dec 14, 2026 PT):** OpenAI demo release: `9475c2f`, [PR #32](https://github.com/Dyllike3/career-center/pull/32), [main CI](https://github.com/Dyllike3/career-center/actions/runs/49470260911), [CodeQL](https://github.com/Dyllike3/career-center/actions/runs/49470260907). Production alias verified READY on deployment `dpl_ED6a6fWxKnLXG8WDgi3UJYp93dxk`. 749 tests and 30 Playwright E2E passed; 94.91% lines, 92.89% statements. The real OpenAI provider is explicitly enabled with a shared lifetime limit of 30 attempts and 8 per account. Read-only quota audit showed zero reservations. Update (same day, later): real authenticated extraction was observed in production by Claude Code through Playwright MCP. 2 of 4 authorized attempts were used, both returned 200, and proposals were saved only after explicit selection ([final QA](../evidence/p3/final-qa/README.md)). The single-account integrated browser matrix passed with one medium defect (QA-1: real-AI requirement names do not match profile skills in saved-job Gap Analysis). The owner reports Site URL corrected and successful public access/login. Fresh signup email and two-account browser isolation remain pending: no second confirmed test account was available.

| Field | Value |
| --- | --- |
| Project | Career Center |
| Authors | Partner A and Partner B — each confirm exact name for Canvas |
| GitHub repository | https://github.com/Dyllike3/career-center |
| Release PR | https://github.com/Dyllike3/career-center/pull/26 |
| Deployed URL | https://career-center-xi.vercel.app (Vercel READY; confirm in independent private window before submission) |
| Thumbnail | Current integrated signed-out home, captured 2026-12-14 from production: [`01-home-signed-out.png`](../evidence/p3/final-qa/screenshots/01-home-signed-out.png). It shows the 5-module home deployed at that time. **Retake after the home-module fix (`p3/21a-home-modules`) is deployed**, so the thumbnail shows all 9 modules |
| Video | Pending actual 5–10 minute recording/upload; [script](demo-recording-script.md) |
| Blog | [Editorial draft](technical-blog-draft.md); pending both authors' confirmation and public publication URL |
| Reflections | Each partner confirms/writes their own ~500-word reflection |
| Submission | Verify exact Canvas instructions, deadline and timezone; attach required links and preserve receipt |

**Project description:** Career Center is an evidence-based career planning application combining skill profiles, interview-guided clarification, saved-job gap analysis, portfolio recommendations, time-budgeted action plans and application tracking. It distinguishes missing information from confirmed skill gaps and requires user confirmation before saving proposals. Next.js and Supabase support a user-scoped full-stack workflow.

**Validation:** 749 tests, 30 Playwright E2E, 94.91% line coverage on latest main CI; eight live SQL RLS test groups; main-triggered Vercel production deployment and 20 signed-out app HTTP checks through the Vercel connector. OpenAI provider deployed with a bounded demo quota; live resume and JD extraction and a single-account signed-in integrated browser matrix verified on 2026-12-14 (one open matching defect, QA-1). The Claude AI PR-review workflow remains skipped in GitHub Actions; a local `claude -p` review ran. Owner reports public access/login; fresh signup email remains to verify. Human review sign-offs are not fabricated.
