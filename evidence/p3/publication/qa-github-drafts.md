# Ready-to-publish GitHub updates — live QA and human testing (2026-12-14)

**Status: drafts, not published.** This machine has no `gh` CLI and no GitHub
credentials, and the project rules require the user's approval before any PR is
modified. Partner A publishes these by hand, or authorizes a session that has
access. All text is sanitized: no email, password, token, cookie or
confirmation link.

The PR pages were read on 2026-12-14 through public web fetches, not the API:

- PRs #1–#7 (Partner A) are open. Each has a C.L.E.A.R. comment and an
  approval from Partner B's account (`yunmengzefang`) on 2026-12-14, while the
  body's "Human review" section still says "Pending".
- PRs #16–#24 (Partner B) are drafts with no human review comments.
- Only the **Human review** and **AI disclosure** sections of #1–#7 are
  replaced below. Every other section stays as published: summary, acceptance
  criteria, TDD evidence, independent AI review, AI percentage, limitations.

**Links.** Evidence links point to branch `p3/20-qa-fixes` and work only after
that branch is pushed (see the push instructions in
`evidence/p3/qa-fixes/README.md`). Until then, remove the links or say
"local, not yet pushed".

- QA report: https://github.com/Dyllike3/career-center/blob/p3/20-qa-fixes/evidence/p3/deploy/qa/README.md
- Fix PR description: `docs/prs/pr-20-qa-fixes.md`. Its PR number is only known once the PR is opened.
- Reviews: https://github.com/Dyllike3/career-center/tree/p3/20-qa-fixes/evidence/p3/reviews (`issue-20-*`)

---

## Shared block (paste into each of #1–#7 under "Human review")

```markdown
### Human testing by Partner A (2026-12-14, staging)
Partner A personally tested the staging deployment of `p3/8-release-readiness`
(commit `04ab7e2`, verified from the Vercel deployment metadata):

1. Registered an account, then received and clicked the confirmation email.
   The link redirected to **localhost** (the Supabase Site URL is not set to the deployment).
2. Signed in with real Supabase authentication.
3. After sign-in the header updated but the page **stayed on the login form**,
   so Partner A navigated to the Career Profile by hand.

### Human-directed, AI-assisted QA (2026-12-14)
Partner A then directed Claude Code (Opus 5.5) to run a scripted browser QA
through Playwright MCP against the same deployment. Partner A signed in to
Vercel for it. The run is automated testing directed by a human, not manual
testing by Partner A.

- Result: **53 passed, 13 bugs (2 P1: QA-1 deployment protection, PROF-1 evidence links), 2 blocked, 4 Partner B features not available on that deployment.**
- Report (sanitized): <QA report link>

Partner A used the report to authorize fixes on `p3/20-qa-fixes`; see <fix PR link>.

Partner A has **not** recorded a line-by-line source review or an independent
test run for this PR. The review below is Partner B's.

### Review by Partner B
Partner B (`yunmengzefang`) posted a C.L.E.A.R. review comment and an approval on
2026-12-14 (see the conversation tab).
```

---

## PR #1 — P3/1 planning contracts

**Human review:** the shared block, plus:

```markdown
QA relevance: no runtime feature of its own. The QA confirmed that the shared
security rules hold on the deployment: every protected API answered `401` when
signed out (A10, A12), and open-redirect `next` values stayed on the site (A6).
```

**AI disclosure:** keep the published text and add:

```markdown
- Follow-up (2026-12-14): live QA and the QA fixes were done with Claude Code
  (Opus 5.5), Playwright MCP, and independent reviewer and security sub-agents
  (`evidence/p3/reviews/issue-20-*.md`). The hook and contract files of this PR
  were not changed by those fixes.
```

## PR #2 — P3/2 auth profile db

**Human review:** the shared block, plus:

```markdown
QA relevance (this PR's features, live on staging):
- Passed:
  - wrong-password message (A3)
  - return to the requested page (A5)
  - open-redirect protection (A6)
  - sign-out, protected pages and APIs after sign-out (A8–A12)
  - profile rules P1–P10, P13–P15: duplicates, Demonstrated needs evidence,
    removing the last evidence never gives Confirmed gap, persistence
- Found and fixed on `p3/20-qa-fixes` (each with a regression test):
  - **PROF-1 (P1):** an invalid evidence link was accepted on screen, then
    blocked every later save
  - **AUTH-1:** signup gave no actionable reason
  - **AUTH-2:** signed-in visitors saw the login form
  - **PROF-2:** a skill was removed without confirmation
- The login redirect: Partner A saw the page stay on the login form after
  sign-in. The automated run saw the redirect work (A4). Treated as
  intermittent; the T9 fix (full-document redirect) is included in
  `p3/20-qa-fixes`.
- Still unverified live: RLS isolation between two real accounts (the
  two-account checks ran against the memory backend in tests), and the email
  confirmation flow (A2 blocked: Site URL → localhost).
```

**AI disclosure:** keep the published text and add:

```markdown
- Follow-up (2026-12-14): PROF-1, AUTH-1, AUTH-2 and PROF-2 fixes on
  `p3/20-qa-fixes` were written by Claude Code (Opus 5.5) test-first and
  reviewed by independent AI reviewer and security sub-agents. Two should-fix
  findings were resolved: signup response bodies could reveal registered
  accounts, and the client was missing the count limits. Human review of those
  fixes by Partner B is pending.
```

## PR #3 — P3/3 resume import

**Human review:** the shared block, plus:

```markdown
QA relevance:
- **Blocked:** AI extraction, including the prompt-injection fixture (R1). The
  deployment answered `503 ai_unavailable` because no AI provider is configured
  there.
- **Passed:**
  - the unavailable-provider path: clear message, text kept, nothing saved, no
    fake results (R2)
  - empty input (R3)
  - over-50,000-character input (R4)
- The live extraction path remains unverified until a provider key is
  configured (approval needed for paid API use).
- Follow-up on `p3/20-qa-fixes`: accepting skills now checks the 200-skill
  limit before applying, so the limit still answers 400 (a review follow-up,
  with a test).
```

**AI disclosure:** keep the published text and add:

```markdown
- Follow-up (2026-12-14): the resume-import limit check change on
  `p3/20-qa-fixes` was made by Claude Code (Opus 5.5) and is covered by the
  existing route test.
```

## PR #4 — P3/7 partner b handoff

**Human review:** the shared block, plus:

```markdown
QA relevance: the staging deployment (`p3/8-release-readiness`) does not
include Partner B's branches. Job Center, Portfolio, Planner and Applications
were therefore "Not Available" (404) there (E3–E6). This is expected for that
branch and is not a defect of this handoff. Partner B's features were not
tested live.
```

**AI disclosure:** keep the published text and add:

```markdown
- Note: the published workflow list says REVIEW was "not yet run". Partner B's
  C.L.E.A.R. review comment was posted afterwards (2026-12-14).
```

## PR #5 — P3/8 release readiness

**Human review:** the shared block, plus:

```markdown
QA relevance (this is the deployed branch):
- **QA-1 (P1, release config):** the staging URL is behind Vercel Deployment
  Protection. Users, graders and Supabase confirmation links hit a Vercel login
  first. The fix is a project setting (a public production alias or turning off
  protection for it), not code.
- **Supabase Site URL:** the confirmation email redirected to localhost (Partner
  A, and A2 blocked). It must be set to the public deployment URL.
- No JS exceptions in the console. No failed requests outside intentional
  negative tests (U3, U4).
- The fixes for this branch's bugs are on `p3/20-qa-fixes`, which is based on
  `p3/ab-integration`. They are not deployed yet, so a live re-test is still
  needed after deployment.
```

**AI disclosure:** keep the published text and add:

```markdown
- Follow-up (2026-12-14): live QA of this deployment was run by Claude Code
  (Opus 5.5) through Playwright MCP, directed by Partner A. Evidence was
  sanitized before commit; raw screenshots were not kept.
```

## PR #6 — P3/4 adaptive interview

**Human review:** the shared block, plus:

```markdown
QA relevance:
- Passed (I1–I10):
  - questions target unknown or unevidenced skills
  - the 1,000-character limit in the UI and on the server
  - "I've used it" with an example, "I know a little", Skip (never a gap)
  - profile unchanged before a decision
  - pending proposals survive a refresh
  - Reject leaves the profile unchanged; Accept applies
- Found and fixed on `p3/20-qa-fixes`:
  - **A11Y-2:** every button was just "Accept"/"Reject"; now "Accept {skill}" /
    "Reject {skill}"
  - **INT-1:** "I know a little" on an already Self-reported skill produced a
    proposal that changes nothing; it now says so
- Partner B's earlier risk note (the decision is claimed before the profile
  save) was not exercised by the QA.
```

**AI disclosure:** keep the published text and add:

```markdown
- Follow-up (2026-12-14): the A11Y-2 and INT-1 fixes were written by Claude
  Code (Opus 5.5) test-first. The no-op explanation reuses the same `nextStatus`
  rule that Accept applies.
```

## PR #7 — P3/6 experiences projects

**Human review:** the shared block, plus:

```markdown
QA relevance:
- Passed (X1–X8): required fields, end date before start date, link validation
  on projects, linking a skill does not change its status, edits persist after
  reload.
- Found and fixed on `p3/20-qa-fixes` (each with a regression test):
  - **PROF-2:** an experience or project was deleted without confirmation
  - **PROF-3 (P2):** renaming a skill left projects linked to the old name;
    links now follow the rename for the signed-in user, with no schema change
  - **A11Y-1:** field errors were not tied to their inputs
- Partner B's request for live database tests still stands: RLS on `projects`
  has not been tested against Supabase.
```

**AI disclosure:** keep the published text and add:

```markdown
- Follow-up (2026-12-14): the PROF-2, PROF-3 and A11Y-1 fixes were written by
  Claude Code (Opus 5.5) test-first, with an Alice/Bob isolation test for the
  link update.
```

---

## Comments for Partner B's PRs #16–#23 and integration PR #24

Each comment is labelled as an AI-assisted QA note. It is **not** a review
approval and not a substitute for Partner A's human C.L.E.A.R. review, which
is still pending for each PR. Post as a plain conversation comment, not as an
"Approve" or "Request changes" review.

Header for every comment:

```markdown
**AI-assisted QA note (Claude Code, Opus 5.5), published by Partner A — not a human review and not an approval.**
Source: live QA of the staging deployment `p3/8-release-readiness` @ `04ab7e2` (2026-12-14) and the follow-up branch `p3/20-qa-fixes` (based on `p3/ab-integration` @ `7caa918`). Report: <QA report link>.
```

### #16 Job Center — target jobs CRUD
```markdown
- Live: **not tested.** `/jobs` was a 404 on the staging deployment because
  that branch does not include Partner B's work (E3). It needs a live check
  after the integrated build is deployed.
- Accessibility: `src/app/jobs/page.tsx` has no `<main>` landmark (the QA
  pattern A11Y-3, fixed for Partner A's pages on `p3/20-qa-fixes`). Not changed
  there because the page is yours.
```

### #17 JD requirement extraction with human confirmation
```markdown
- Live: **not tested** (`/jobs` 404 on staging).
- Related blocker: the staging deployment has no AI provider. Resume Import
  answered `503 ai_unavailable` (R1). JD extraction will be blocked in the same
  way until a provider key is configured, which needs approval for paid API
  use. The unavailable path (clear error, nothing saved) is worth checking live.
```

### #18 Production Gap Analysis per target job
```markdown
- **E2E race in `e2e/job-gap-analysis.spec.ts`:** it fails 2 runs out of 2 under
  the full suite on the untouched integration head `7caa918`, and passes 8/8
  when run alone.
  - Cause: after `addSkill(page, "Kubernetes", …)` the test calls
    `page.goto("/jobs")` without waiting for the profile save. The last skill
    never reaches the server, so Kubernetes is classified Unknown, not
    Confirmed gap.
  - Suggested fix: wait for the `PUT /api/profile` response (as
    `e2e/profile.spec.ts` does) before navigating.
  - Evidence: `evidence/p3/qa-fixes/validation/e2e-baseline-7caa918-run*.txt`.
- **PRIV-1 (found live on the homework Gap Analysis):** the browser-only target
  role was stored under one shared key, so a second account in the same
  browser saw the first account's role.
  - `p3/20-qa-fixes` changes your `src/app/gap-analysis/page.tsx`,
    `src/lib/gapAnalysis.ts` and `src/app/useStoredString.ts`: the key is now
    per signed-in user (id from `/api/me`), the legacy key is discarded, and
    `<main>` is added.
  - Please review those changes. Each account's role still stays in that
    browser after sign-out; moving it server-side would close that.
```

### #19 Portfolio Recommendations · #20 Career Planner · #21 Application Tracker
(one comment each, same text with the page name changed)
```markdown
- Live: **not tested** (404 on the staging deployment, E4–E6).
- Accessibility: `src/app/<portfolio|planner|applications>/page.tsx` has no
  `<main>` landmark (A11Y-3 pattern). Not changed on `p3/20-qa-fixes`.
- If the page has destructive deletes, consider the same confirmation as
  PROF-2. This was not checked here.
```

### #22 CI/CD pipeline, coverage and security gates
```markdown
- Local Windows finding:
  - `scripts/format-check-changed.mjs` calls `execFileSync("npx", …)` without a
    shell, which fails on Windows (`npx` is `npx.cmd`). The format gate
    therefore cannot run locally there, so it was checked by hand
    (`evidence/p3/qa-fixes/validation/format.txt`).
  - Four tests in `scripts/cli.test.mjs` also fail on Windows with `EPERM` when
    they create a `node_modules` symlink.
  - Both also fail on the base. CI on Linux is unaffected.
- The integration head already had 12 Partner A files that are not
  Prettier-formatted. `p3/20-qa-fixes` did not reformat them, which leaves the
  planned whole-repo `style:` commit as the place to do it.
```

### #23 Independent review skill and reviewer/security agents
```markdown
- Usage note: on `p3/20-qa-fixes` the definitions in
  `.claude/agents/pr-reviewer.md` and `security-reviewer.md` were followed by
  two separate read-only sub-agent contexts. They were launched as
  general-purpose agents with the definition files as instructions, not as
  registered agent types.
- Both produced C.L.E.A.R. and SA1–SA8 reports with concrete, verified
  findings: `evidence/p3/reviews/issue-20-*.md`.
- One real should-fix (a signup response that revealed registered accounts)
  was found by both independently.
```

### #24 Integrate Partner A and B delivery
```markdown
- `p3/20-qa-fixes` is based on this PR's head (`7caa918`). It merges T9
  (login redirect) and fixes all 13 QA bugs except QA-1 (infra) and UI-2
  (optional).
  - Each fix has RED/GREEN commits and a regression test.
  - Validation at `21732a1`: lint, typecheck and build pass; 727/731 unit tests
    (the 4 failures are Windows-only `EPERM`); coverage 92.9 % statements;
    E2E 29/30.
  - The one E2E failure is the pre-existing `job-gap-analysis` race (see the
    #18 note).
- Partner B files touched: `src/app/gap-analysis/page.tsx`,
  `src/lib/gapAnalysis.ts` and `src/app/useStoredString.ts` (PRIV-1, `<main>`).
  Human review requested.
- Still open for release:
  - QA-1 (Vercel protection) and the Supabase Site URL
  - live RLS and auth verification
  - AI provider credentials
  - a live re-test after the integrated build is deployed
```

---

## Read-back checklist after publishing

For each updated PR and posted comment, open the page and confirm:

1. The text appears as intended, with links that resolve once the branch is pushed.
2. There is no email address other than `@example.*`, no password, no token, no
   cookie and no confirmation link.
3. No approval or "request changes" was submitted, and no comment claims to be a
   human review.
