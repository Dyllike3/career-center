# Live deployment QA — 2026-12-14

> **Sanitized for privacy.** This copy replaces the tester-account email with
> `[REDACTED_EMAIL]`, its password with `[REDACTED_PASSWORD]` (it never appeared
> in these files), and Vercel request IDs with `[REDACTED_REQUEST_ID]`. Screenshots
> 04–21 and 23 have opaque black boxes over the header account area or the typed
> email, labelled `[REDACTED_EMAIL]`. Nothing else was changed: results,
> timestamps, reproduction steps and observations are as recorded. The deployment
> URL keeps the Vercel team slug because it identifies what was tested.
> See "Sanitization record" at the end.

- **Target:** https://career-center-7fv87aep7-dyllike-5514.vercel.app
- **Deployment:** branch `p3/8-release-readiness`, commit `04ab7e2`, Vercel
  **staging** environment with Deployment Protection. Verified by the user from
  the Vercel deployment metadata after the run (the app itself exposes no version).
- **Tester:** Claude Code (Opus 5.5) driving Chrome through Playwright MCP
  (`browser_*` tools, incl. `browser_run_code_unsafe` for scripted UI clicks and
  fills); curl for unauthenticated header probes.
- **Time:** 2026-12-14, 13:36–13:50 UTC.
- **Viewports:** 1280×900 desktop; 375×812 mobile.

## How the run went

1. **Run 1 (13:36):** blocked. Every URL, including `/api/*`, answered `302`
   to `vercel.com/sso-api` (Vercel Deployment Protection). See
   `logs/http-probe.txt`, `screenshots/01-…`.
2. The user signed in to Vercel **themself** in the Playwright window. The
   tester never handled Vercel credentials.
3. A dedicated test account could not be created (see AUTH-1). The user then
   supplied the account `[REDACTED_EMAIL]` for testing. Before writing
   anything, the tester confirmed via the API that it held **no** skills,
   experiences, projects, or interview answers. All records created were fictional
   and marked `[QA-TEST]` where the field allowed it. Skill names stay plain
   (`Python`, `SQL`…) because Gap Analysis matches on names.
4. Cleanup through the UI returned the account to empty (see "Cleanup").

## Human testing before this run (reported by Partner A)

Partner A personally tested the deployment before directing this run, and reported:
registering an account, receiving and clicking the confirmation email, finding that
the link redirected to **localhost**, signing in with real Supabase authentication,
and finding that a successful sign-in updated the header but **stayed on the login
form**, so they navigated to the Career Profile by hand. Partner A then directed
this Playwright MCP run and used its report to authorize the fixes below. The run
itself is **human-directed, AI-assisted automated browser testing**, not manual
testing by Partner A.

## Results summary

| Result | Count |
| --- | --- |
| Passed | 53 |
| Failed (bug found) | 14 rows → 13 distinct bugs below |
| Blocked | 2 (A2 email-confirmation link, R1 AI extraction); A1 registration was also blocked by its failure |
| Not Available | 4 (all Partner B features) |

### 1. Environment and availability

| # | Scenario | Expected | Observed | Result |
| --- | --- | --- | --- | --- |
| E1 | Reach the deployment | App loads | Vercel login wall until a human signs in to Vercel | **Failed → QA-1** (then unblocked by the user) |
| E2 | Feature inventory | — | Home and nav: Profile, Experience & Projects, Resume Import, Interview, Gap Analysis | Info |
| E3 | Job Center / JD extraction (`/jobs`) | — | 404 | **Not Available** |
| E4 | Portfolio (`/portfolio`) | — | 404 | **Not Available** |
| E5 | Career Planner (`/planner`) | — | 404 | **Not Available** |
| E6 | Application Tracker (`/applications`) | — | 404 | **Not Available** |

### 2. Authentication

| # | Scenario | Expected | Observed | Result |
| --- | --- | --- | --- | --- |
| A1 | Register `qa-career-center-20261214@example.com` | Account created or "check your email" | `POST /api/auth/login` (mode signup) → `401`, "Could not sign up with those details." No reason given (screenshot 03) | **Failed → AUTH-1** (registration **Blocked** for this run) |
| A2 | Email confirmation link → localhost (known issue) | Link opens the deployment | Could not receive a confirmation email. The app's `/auth/confirm` callback stays on the deployment origin and sends bad or expired tokens (incl. `next=https://example.com`) to `/login?error=confirm` with a clear message (screenshot 23). The Supabase **Site URL / email template** that builds the link was not observable | **Blocked** (known issue unverified) |
| A3 | Wrong password | Generic error, stay on page | "Email or password is incorrect." (screenshot 04) | Passed |
| A4 | Successful login navigates away (known issue) | Leaves `/login` | `/login?next=%2Fprofile` → `/profile` | **Passed: the known issue is fixed in this build** |
| A5 | Return to the originally requested page | `next` honoured | `/profile` and `/gap-analysis` both returned correctly | Passed |
| A6 | Open-redirect `next` values | Stay on site | `https://example.com/…`, `//example.com/qa`, `/\example.com` → `/profile` | Passed |
| A7 | Visit `/login` while signed in | Redirect, or "already signed in" | Full sign-in form shown, with the signed-in header above it (screenshot 05) | **Failed → AUTH-2** |
| A8 | Sign out | Session ends | `POST /api/auth/logout` 200 → `/login`, header shows "Sign in" (screenshot 22) | Passed |
| A9 | Protected pages after sign-out | Redirect to login | All 5 pages → `/login?next=…` | Passed |
| A10 | Protected APIs after sign-out | 401 | `GET` me/profile/experiences/projects/interview answers and `PUT /api/profile` → 401 | Passed |
| A11 | Back button after sign-out | No cached private data | Lands on the login page | Passed |
| A12 | Signed-out probe of all APIs | 401 JSON | 401 `{"error":{"code":"unauthorized","message":"Please sign in."}}` | Passed |

### 3. Career Profile and evidence

| # | Scenario | Expected | Observed | Result |
| --- | --- | --- | --- | --- |
| P1 | Blank skill | Rejected | "Skill name is required.", no save | Passed |
| P2 | Create 6 skills (Python, SQL, Java, Docker, Kubernetes, DSA) | Saved | 6× `PUT /api/profile` 200 (screenshot 06) | Passed |
| P3 | Demonstrated without evidence | Not allowed | "Demonstrated (needs evidence)" option disabled in Add and Edit | Passed |
| P4 | Add evidence, then mark Demonstrated | Allowed | Python and SQL → Demonstrated | Passed |
| P5 | Duplicates `Python`, `  python  `, `PYTHON` | Rejected | `"Python" is already in your profile.`, count unchanged | Passed |
| P6 | Rename Java → `sql` (duplicate) | Rejected | `"SQL" is already in your profile.` | Passed |
| P7 | Rename to blank | Rejected | "Skill name is required." | Passed |
| P8 | Rename Java → Java SE → Java | Saved | 200 / 200 | Passed |
| P9 | Edit, then Cancel | No change | Name and status unchanged | Passed |
| P10 | Evidence with a blank description | Rejected | "Evidence description is required." | Passed |
| P11 | Evidence link `not a url`, `javascript:alert(1)`, `ftp://…` | Rejected on the field | Accepted in the UI with no field error. The server rejects the next save (`400 skills.0.evidence.1.url: Link must start with http:// or https://.`), and **every later save** fails until the item is removed. Only a generic banner is shown (screenshot 07) | **Failed → PROF-1** |
| P12 | Reload after P11 | — | All edits made after the invalid link are lost silently; no unsaved-changes warning | **Failed → PROF-1** |
| P13 | Remove 1 of 2 evidence items | Still Demonstrated | Demonstrated | Passed |
| P14 | Remove the last evidence from Demonstrated SQL | Self-reported, never Confirmed gap | Self-reported + explanation; server agrees (`self-reported`, 0 evidence) | Passed |
| P15 | Persistence after reload | Same data | Same 6 skills, statuses, evidence | Passed |
| P16 | Remove skill (Cancel path) | Confirm, or undo | Removed immediately; no confirmation, no undo | **Failed → PROF-2** |
| P17 | Skill rename keeps project links | Links follow the skill | After Docker → "Docker Engine", project still lists "Docker" (stored by name), a link to a skill that no longer exists (screenshot 10) | **Failed → PROF-3** |

### 4. Experiences and projects

| # | Scenario | Expected | Observed | Result |
| --- | --- | --- | --- | --- |
| X1 | Blank experience | Rejected | "Job title is required." / "Organization is required." (server 400) | Passed |
| X2 | End date before start date | Rejected | "End date cannot be before the start date." (screenshot 08) | Passed |
| X3 | Create the fictional internship | Saved | 200 | Passed |
| X4 | Project link `not a url`, `javascript:alert(1)` | Rejected | "Link must be an http(s) address of at most 2000 characters." (server 400) | Passed |
| X5 | Create the 3 projects with linked skills | Saved | 3× 200 | Passed |
| X6 | Linking a skill does not change status | Unchanged | Profile identical before and after (Docker stayed Unknown while linked) | Passed |
| X7 | Edit descriptions and add a link | Saved | `PUT` 200 ×2 | Passed |
| X8 | Persistence after reload | Same data | Edited text present after reload (screenshot 09) | Passed |
| X9 | Delete experience (Cancel path) | Confirm, or undo | Deleted immediately; no confirmation | **Failed → PROF-2** (same pattern) |
| X10 | Field errors announced to assistive technology | `aria-invalid` / `aria-describedby` / live region | None set; errors are plain `<p>` | **Failed → A11Y-1** |

### 5. Adaptive Interview

| # | Scenario | Expected | Observed | Result |
| --- | --- | --- | --- | --- |
| I1 | Questions target unknown or unevidenced skills | Docker, Java, DSA; not Python/SQL/Kubernetes | Exactly Docker (unknown), Java, DSA (self-reported, no evidence) | Passed |
| I2 | Answer over 1,000 characters (UI) | Rejected clearly | Counter "1,001 / 1,000", "Your example must be at most 1000 characters.", no request (screenshot 11) | Passed |
| I3 | Answer over 1,000 characters (server) | 400 | `400 answer: Your answer must be at most 1000 characters.` | Passed |
| I4 | Docker "I've used it" with an example | Pending proposal | Proposal: Self-reported + evidence text | Passed |
| I5 | Java "I know a little" | Pending proposal | Proposal: Self-reported (Java is already Self-reported, so it changes nothing) | Passed (note INT-1) |
| I6 | DSA Skip | No proposal, never a gap | No request, no proposal; DSA stays Self-reported | Passed |
| I7 | Profile unchanged before a decision | Unchanged | Identical | Passed |
| I8 | Pending proposals after a refresh | Still there | Both still listed (the skipped question is asked again) | Passed |
| I9 | Reject Java | Profile unchanged | Unchanged | Passed |
| I10 | Accept Docker | Applied | Docker Unknown → Self-reported with the example as evidence; "Docker updated in your profile." (screenshot 13) | Passed |
| I11 | Accept/Reject buttons identifiable | Names include the skill | Every button is just "Accept"/"Reject" | **Failed → A11Y-2** |

### 6. Gap Analysis ("AI Engineer Intern")

| # | Scenario | Expected | Observed | Result |
| --- | --- | --- | --- | --- |
| G1 | Classification | Python, SQL Demonstrated; Docker, DSA Self-reported; Kubernetes Confirmed gap; JavaScript, LLM Evaluation **Unknown** | Exactly that (screenshot 14) | Passed |
| G2 | Counts | 2/2/1/2 = 7 | 2/2/1/2 | Passed |
| G3 | Clarification prompts | JavaScript, LLM Evaluation, DSA | The same three, with clear text | Passed |
| G4 | Duplicate requirements `python`, `  SQL  ` | Rejected | `"Python" is already a requirement.` etc. | Passed |
| G5 | Profile update stays consistent (add JavaScript, Self-reported) | Moves to Self-reported | 2/3/1/1; prompt changed to "You report JavaScript but have no evidence yet" | Passed |
| G6 | Target role persists | Kept | Kept across navigation (`localStorage`) | Passed |
| G7 | Target role after sign-out | Cleared or per-user | Still in `localStorage` under the user-agnostic key `career-center:target-role:v1` | **Failed → PRIV-1** |

### 7. Resume Import

| # | Scenario | Expected | Observed | Result |
| --- | --- | --- | --- | --- |
| R1 | Extract from a fictional resume (with a prompt-injection line) | Proposals | `503 ai_unavailable` in ~0.6 s; the AI provider is not available on this deployment | **Blocked** (extraction and injection handling untested) |
| R2 | Provider unavailable: clear error, input kept, no fake results | — | "The AI service is unavailable right now. Nothing was saved; your text is still here." Text kept (777 chars); profile unchanged (screenshot 15) | Passed |
| R3 | Empty submit | Rejected locally | "Paste your resume text first.", no request | Passed |
| R4 | Over 50,000 characters | Rejected locally | "Resume text is 50,011 characters; the limit is 50,000…", no request | Passed |

### 8. Usability, layout, console, network

| # | Scenario | Observed | Result |
| --- | --- | --- | --- |
| U1 | Mobile 375 px: header nav | Nav extends to 404 px; the last link is cut to "Gap Anal…" (screenshots 16–21). No sideways page scroll | **Failed → UI-1** |
| U2 | Mobile: profile length | Every skill shows a full evidence form, so the page is very long (screenshot 17) | **Failed → UI-2** (improvement) |
| U3 | Console | Only `Failed to load resource` for intentional negative tests and probes (400/401/404/405/503); no JS exceptions (`logs/console-app-errors.txt`) | Passed |
| U4 | Failed network requests | None outside the intentional tests | Passed |
| U5 | Landmarks | `/profile` and `/gap-analysis` have no `<main>`; the others do | **Failed → A11Y-3** |
| U6 | First-time user clarity | Home explains each module; status legend on Profile; "Missing evidence does not imply missing ability" repeated; the Interview and Resume Import intros say nothing is saved without confirmation. Gap Analysis's target role is browser-only, with no hint of that | Passed (with PRIV-1) |
| U7 | Broken links / buttons | None found in nav, home cards, back links, signup/login cross-links | Passed |

## Bugs (prioritized)

| ID | P | Summary | Repro |
| --- | --- | --- | --- |
| QA-1 | **P1** (release config) | The deployment is behind Vercel Authentication. Users, graders, and Supabase confirmation links hit a Vercel login first | `curl -I <deployment>/` → `302 vercel.com/sso-api` (`logs/http-probe.txt`) |
| PROF-1 | **P1** | An invalid evidence link is accepted by the UI and then blocks **all** later profile saves. The banner is generic ("Some fields are invalid.") and doesn't name the field. Reloading silently discards every edit made after it. (The server correctly refuses to store it, so no invalid URL reaches the DB.) | Profile → any skill → Evidence description "x", Link `not a url` → Add evidence → (no error) → edit any other skill → banner "Your latest changes are not saved yet." → reload → those edits are gone |
| AUTH-1 | **P2** | Signup failure shows only "Could not sign up with those details.", so the user can't tell why (invalid domain, email-sending limit, weak password…). Also blocks creating test accounts | `/signup` → `qa-…@example.com` + strong password → Create account |
| PROF-2 | **P2** | Removing a skill (with all its evidence) or deleting an experience is immediate, with no confirmation or undo | Profile → "Remove Python" → gone; Experience → "Delete experience: …" → gone |
| PROF-3 | **P2** | Project ↔ skill links are stored by name and are not updated when a skill is renamed, leaving links to a skill that no longer exists | Link Docker to a project → Profile → rename Docker → "Docker Engine" → Experience page still shows "Skills: Python, Docker" |
| PRIV-1 | **P2** | The Gap Analysis target role stays in `localStorage` after sign-out under a key not tied to the user. Judging by the key name, another account on the same browser would see it (not tested with a second account) | Set a role → Sign out → DevTools `localStorage['career-center:target-role:v1']` still holds it |
| AUTH-2 | **P3** | `/login` while signed in shows the sign-in form under a signed-in header | Sign in → open `/login` |
| A11Y-1 | **P3** | Form errors are not tied to their inputs (`aria-invalid`, `aria-describedby`) or announced | Experience → Add experience with empty fields → inspect inputs |
| A11Y-2 | **P3** | Interview "Accept"/"Reject" buttons have the same names for every proposal | Two pending proposals → accessibility tree |
| A11Y-3 | **P3** | `/profile` and `/gap-analysis` have no `<main>` landmark | Accessibility tree |
| UI-1 | **P3** | The header nav is cut off at 375 px | Mobile viewport, any signed-in page |
| UI-2 | **P3** | Mobile profile very long (a full evidence form per skill) | Mobile `/profile` with 7 skills |
| INT-1 | **P3** | "I know a little" on an already Self-reported skill creates a proposal that changes nothing | Interview → Java → "I know a little" |

## Recommended fixes (in order)

1. **QA-1:** decide on Deployment Protection for the submitted/production URL
   (turn it off, or use a public production alias) and set the Supabase Site URL
   to that public URL. Then re-test A1/A2 with a mailbox you control.
2. **PROF-1:** validate evidence links in the browser with the same rule as the
   server (`http(s)://`, ≤ 2000 chars) before adding the item. Show the server's
   `fields` message next to the item it names. Warn before unload while
   changes are unsaved.
3. **PROF-2:** add a confirmation, or an undo toast, for skill removal and
   experience/project deletion.
4. **PROF-3:** link projects to skill **ids**, or update `skillNames` when a skill is renamed.
5. **PRIV-1:** clear the target role on sign-out, or key it by user id (or move it
   server-side, as the production Gap Analysis plans).
6. **AUTH-1:** keep account-enumeration safety, but give actionable hints for
   errors that don't reveal accounts (invalid email, weak password, email
   rate limit). Check whether Supabase rejects `example.com` addresses or can't send mail.
7. P3 polish: AUTH-2 redirect, A11Y-1/2/3, UI-1 nav wrap, UI-2 collapsible evidence forms, INT-1.

## Fix status on `p3/20-qa-fixes` (added 2026-12-14, after the QA run)

The results tables above are unchanged and describe the staging deployment
`04ab7e2` as tested. Everything in this section concerns the follow-up branch
`p3/20-qa-fixes` (based on `p3/ab-integration` `7caa918`, the PR #24 head). It
is **committed locally, not pushed and not deployed**, so none of these fixes
has been verified on Vercel yet.

| Bug | Status on the branch | Regression evidence | Commits |
| --- | --- | --- | --- |
| QA-1 | **Open, infra.** Vercel Deployment Protection and the Supabase Site URL are project settings; not changed here | none possible in code | — |
| PROF-1 (P1) | Fixed. Browser uses the server's rules (`http(s)://`, ≤ 2000 chars); inline error on the item; server field errors name the skill and evidence item; warns before leaving while unsaved | `src/lib/profile.test.ts`, `src/app/profile/page.test.tsx`, `e2e/profile.spec.ts` (fails on the pre-fix code, passes after); `evidence/p3/tdd/issue-20-evidence-link-validation/` | `063b7bf` RED, `d69c883` GREEN, `9aefb8f` refactor, `18bbb7c` E2E; count limits (review R3) `1cc1bd3`/`69938b8` |
| PRIV-1 | Fixed. Target role stored per signed-in user id; the old shared key is discarded, not migrated; on account-load failure no role is shown | `src/app/gap-analysis/page.test.tsx` (two accounts), `e2e/target-role-isolation.spec.ts` (reproduced the leak in RED); `evidence/p3/tdd/issue-20-priv1-target-role/` | `e02cce4` RED, `40f6cae` GREEN |
| AUTH-1 | Fixed. Weak password, unusable email, rate limit, provider/signup disabled get specific messages; "already registered" gets the same status and body as a new unconfirmed signup (no enumeration); provider text never returned. Keep Supabase "Confirm email" on, or new and existing addresses become distinguishable | `src/app/api/auth/signup-errors.test.ts`; `evidence/p3/tdd/issue-20-auth1-signup-errors/` | `10f81e7` RED, `ceea91f` GREEN, review fix `e7bb47c`/`b2bf4c7` |
| AUTH-2 + login redirect | Fixed by merging T9 (`p3/19-login-redirect`): full-document redirect after sign-in, safe `next`, signed-in visitors leave `/login` and `/signup` | T9 tests and production-build repro `evidence/p3/tdd/issue-19-login-redirect/` | `a687729` merge (`02684a7`, `b28332c`, `28b8638`) |
| PROF-2 | Fixed. Confirmation dialog naming the item (and, for skills, how many evidence items go with it) before removing a skill, experience, or project | `src/app/profile/page.test.tsx`, `src/app/experience/page.test.tsx`, `e2e/profile.spec.ts`; `evidence/p3/tdd/issue-20-prof2-delete-confirmation/` | `93eac52` RED, `fbcb9f5` GREEN |
| PROF-3 | Fixed without a schema change. Saving the profile renames matching project links (by skill id before/after) for the signed-in user only | `src/lib/careerHistory.test.ts`, `src/app/api/experiences/careerHistory.test.ts` (incl. other-user isolation); `evidence/p3/tdd/issue-20-prof3-skill-rename-links/` | `438c877` RED, `bfb127e` GREEN |
| A11Y-1 | Fixed for experience/project forms (`aria-invalid`, `aria-describedby`); profile evidence form done with PROF-1; login/signup already had it | `src/app/experience/page.test.tsx` | `55c6bea` RED, `2e4e931` GREEN |
| A11Y-2 | Fixed. Buttons are "Accept {skill}" / "Reject {skill}" | `src/app/interview/page.test.tsx`, `e2e/interview.spec.ts` | same |
| A11Y-3 | Fixed for `/profile`, `/gap-analysis`, `/login`, `/signup`. **Not changed:** Partner B pages `/jobs`, `/portfolio`, `/planner`, `/applications` also lack `<main>` (flagged for Partner B) | `src/app/profile/page.test.tsx`, `src/app/gap-analysis/page.test.tsx`, `src/app/login/LoginForm.test.tsx` | same |
| UI-1 | Fixed. Header nav wraps; no horizontal overflow at 375 px | `e2e/mobile-nav.spec.ts` (failed at 74.6 % visible before) | same |
| INT-1 | Fixed. A proposal that changes nothing says "X is already Self-reported, so accepting changes nothing" | `src/app/interview/page.test.tsx` | same |
| UI-2 | **Open** (optional improvement; collapsible evidence forms not done) | — | — |

Independent AI reviews (C.L.E.A.R. and security, separate contexts) found no
blocking issue; two should-fix findings were fixed test-first
(`evidence/p3/reviews/issue-20-*.md`). PRIV-1 note: each account's role still
lives in that browser's storage after sign-out (not shown to other accounts);
server-side storage is the recommended follow-up.

Validation on the branch after the review fixes (`evidence/p3/qa-fixes/validation/`):
lint and typecheck pass; 727 of 731 tests pass in `npm test`, and coverage
(without `scripts/cli.test.mjs`) is 722/722 with 92.9 % statements / 95.0 % lines. The 4 failures in `scripts/cli.test.mjs`
are Windows symlink `EPERM` errors, which also occur on the base. `npm run build` passes.
Full E2E: 29 passed, 1 failed (`e2e/job-gap-analysis.spec.ts`, Partner B). That
spec also fails twice in a row on the untouched base `7caa918` under the full
suite, and passes 8/8 when run alone. It navigates away right after adding a
skill without waiting for the save. This is a pre-existing test race, noted for
Partner B and not changed here.

Still to do outside this branch: QA-1 and the Supabase Site URL (the
confirmation link went to localhost); a live re-test of the auth redirect and
signup errors on Vercel; production AI provider credentials for Resume Import /
Job Center; and the Partner B items above.

## Cleanup

Through the UI: deleted the experience and 3 projects, removed all 7 skills,
cleared the target role. Afterwards `GET /api/profile`, `/api/experiences`,
`/api/projects`, `/api/interview/answers` all returned empty lists. The two
**decided** interview answers (Docker accepted, Java rejected) may remain
stored as history. The UI offers no way to delete them, and their storage was
not checked. No source code, schema, deployment setting, or other user's data
was touched.

## Evidence index

- `screenshots/01–23-*.png`: see the references in the tables above.
- `logs/http-probe.txt`: unauthenticated header probe (nonces redacted).
- `logs/console-app-errors.txt`: app-origin console warnings/errors for the whole session.
- `logs/playwright-mcp-calls.md`: Playwright MCP calls in order.

## Sanitization record (2026-12-14)

- Text files (`README.md`, `logs/*`): the account email → `[REDACTED_EMAIL]`
  (1 place), Vercel `x-vercel-id` request IDs → `[REDACTED_REQUEST_ID]` (4).
  The password, SSO nonces, Sentry keys, cookies, tokens, user IDs and
  confirmation links were already absent; a regex scan for each found none.
- Screenshots: redacted by drawing opaque boxes on a canvas and re-encoding
  the PNG (the original pixels are not recoverable). Boxes: header account area
  on signed-in desktop shots 05–15 and 23, header account line on mobile shots
  16–21, the Email input on 04. Shots 01, 02, 03 (a fictional `example.com`
  address only) and 22 needed no redaction. Every box was checked on a contact
  sheet of the redacted areas.
- The unredacted originals were not committed. While moving them out of the
  planning checkout, a chained delete removed the raw PNGs after a failed move.
  The redacted copies had already been written, so no test evidence is lost.
  Only the unpublishable originals are gone.
