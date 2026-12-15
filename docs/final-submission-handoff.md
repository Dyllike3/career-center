# Final submission handoff — current technical release

> **Latest verified status (Dec 14, 2026 PT):** OpenAI demo release: `9475c2f`, [PR #32](https://github.com/Dyllike3/career-center/pull/32), [main CI](https://github.com/Dyllike3/career-center/actions/runs/49470260911), [CodeQL](https://github.com/Dyllike3/career-center/actions/runs/49470260907). Production alias verified READY on deployment `dpl_ED6a6fWxKnLXG8WDgi3UJYp93dxk`. 749 tests and 30 Playwright E2E passed; 94.91% lines, 92.89% statements. The real OpenAI provider is explicitly enabled with a shared lifetime limit of 30 attempts and 8 per account. Read-only quota audit showed zero reservations. Update (same day, later): real authenticated extraction was observed in production by Claude Code through Playwright MCP. 2 of 4 authorized attempts were used, both returned 200, and proposals were saved only after explicit selection ([final QA](../evidence/p3/final-qa/README.md)). The single-account integrated browser matrix passed with one medium defect (QA-1: real-AI requirement names do not match profile skills in saved-job Gap Analysis). The owner reports Site URL corrected and successful public access/login. Fresh signup email and two-account browser isolation remain pending: no second confirmed test account was available.

Use [final execution handoff](final-execution-handoff.md) for the consolidated remaining work.

**Production:** https://career-center-xi.vercel.app · **Repository:** https://github.com/Dyllike3/career-center · **Merged release:** [#26](https://github.com/Dyllike3/career-center/pull/26) · [Verification](../evidence/p3/deploy/production-release-2026-12-14.md).

## Prepared and verified

- Candidate 737 tests / 30 E2E / 94.98% lines; candidate and main CI passed; independent candidate CodeQL check passed.
- Main-triggered production READY; 20 HTTP checks; eight live RLS groups, eight migrations and grant regression verified.
- [A-directed C.L.E.A.R. reviews](https://github.com/Dyllike3/career-center/pull/24#pullrequestreview-6344624490) posted on #16–#24, with scope/limitations. Review branches still available.
- README, Mermaid architecture, [rubric checklist](p3-checklist.md), [blog draft](technical-blog-draft.md), [recording script](demo-recording-script.md), [showcase fields](showcase-submission-template.md), and factual Sprint 1/2 retrospective drafts prepared.

## What the partners still need to do

| Owner | Task | Evidence required |
| --- | --- | --- |
| A | Open production in incognito; set Supabase Authentication URL Configuration Site URL to https://career-center-xi.vercel.app; test email/sign-in | Actual browser observations and confirmation success; no credentials in evidence |
| A/B | Single-account integrated flows: **done 2026-12-14** ([final QA](../evidence/p3/final-qa/README.md)). Remaining: a second confirmed synthetic account for browser isolation, and fresh signup email delivery | Synthetic data, reloads, isolation, redacted screenshots |
| A/B | Complete reciprocal human C.L.E.A.R. confirmation; B specifically review #25; each confirms AI contribution disclosure | Actual personal review comments, no invented approvals |
| A/B | Real AI: provider live and observed (2 of 4 authorized attempts used). Remaining: B fixes or accepts QA-1 (requirement-name matching); both partners record the prompt-injection risk decision (`security.md`); the owner decides on a Claude CI token ([steps](../evidence/p3/claude-p/README.md)) | Decision records; one CI run if enabled |
| A/B | Supply real Sprint 1/2 planning decisions, retrospective observations and 12 authentic standups (3 each per sprint) | Original messages with dates/links; do not backdate or fabricate |
| A/B | `/review-pr` actual invocation with named agents and simultaneous worktrees: **done 2026-12-14** ([summary](../evidence/p3/reviews/pr-32-summary.md), [worktrees](../evidence/p3/worktrees/2026-12-14-final-parallel.md)). B: human C.L.E.A.R. review of PR #32 and of the doc changes to the shared contracts (`api-contracts.md`, `database-schema.md`) | Personal review comments |
| A/B | Approve and publish paired technical blog | Stable public article URL with real bylines |
| A/B | Record and upload 5–10 minute demo | Working public video URL, actual recording |
| Each | Write/verify personal ~500-word reflection | Individual authentic text |
| A/B | Verify course approval, deadline and roles interpretation; fill Showcase and Canvas | Original instructions, actual submission receipt |

The owner reports successful public access/login; independent automated authenticated validation remains incomplete. Do not treat the preview URL as the production submission link. The real OpenAI provider is deployed and live extraction was observed on 2026-12-14. Do not present fake output as live extraction, and do not spend the shared quota on retries. The repository records the user-directed decision to release before remaining personal reviews; this does not satisfy the course's human-review requirement by itself.
