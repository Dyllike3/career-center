# Final submission handoff — current technical release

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
| A/B | Verify integrated signed-in feature flows with two controlled accounts | Synthetic data, reloads, isolation, screenshots/trace with redaction |
| A/B | Complete reciprocal human C.L.E.A.R. confirmation; B specifically review #25; each confirms AI contribution disclosure | Actual personal review comments, no invented approvals |
| A/B | Decide real AI scope/authorized budget; if necessary implement/test provider and CI AI review | Real approved provider and successful run, or professor-accepted limitation |
| A/B | Supply real Sprint 1/2 planning decisions, retrospective observations and 12 authentic standups (3 each per sprint) | Original messages with dates/links; do not backdate or fabricate |
| A/B | If needed, demonstrate actual registered agent /review-pr invocation and genuine simultaneous worktree use | Real transcripts and evidence, not simulations represented as execution |
| A/B | Approve and publish paired technical blog | Stable public article URL with real bylines |
| A/B | Record and upload 5–10 minute demo | Working public video URL, actual recording |
| Each | Write/verify personal ~500-word reflection | Individual authentic text |
| A/B | Verify course approval, deadline and roles interpretation; fill Showcase and Canvas | Original instructions, actual submission receipt |

A public production deployment exists but independent public-browser access has not been verified. Do not treat the preview URL as the production submission link. The real AI provider is still disabled; do not present fake output as live extraction. The repository records the user-directed decision to release before remaining personal reviews; this does not satisfy the course's human-review requirement by itself.
