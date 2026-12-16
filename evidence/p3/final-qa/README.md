# Production QA — final delivery (2026-12-14 PT)

Driven by Claude Code with real Playwright MCP tool calls (`.mcp.json`, `@playwright/mcp@0.0.86`, Chrome, isolated) against **https://career-center-xi.vercel.app**. The run lasted from about 21:35 to 21:51 PT (05:35–05:51 UTC on 12-15, from the MCP snapshot file names).

## Setup and limits

- **Deployment.** The production alias was tested as served. This session could not observe which commit is deployed (no Vercel CLI or credentials). The handoff names deployment `dpl_ED6a6fWxKnLXG8WDgi3UJYp93dxk` at main `9475c2f`, but that is the owner's report and was not checked here.
- **Account A.** The owner signed in manually in the Playwright browser; no credentials were passed through the conversation. The account started empty: `/api/profile`, `/api/projects`, `/api/experiences`, `/api/jobs`, `/api/recommendations`, `/api/plans`, and `/api/applications` all returned 0 records. Its email is redacted in every screenshot by DOM text replacement before capture, and is not recorded here.
- **Account B.** Not available. The owner had no second confirmed synthetic account, and email confirmation stays enabled. **Two-account browser isolation and fresh sign-up email delivery were therefore not tested** (blockers, see below). The isolated second browser context was used only signed out.
- **Data.** All data was fictional and prefixed `QA1215` (Example Corp, "Alex Rivera (fictional test persona)").

## Results

| # | Area | Check | Result |
| --- | --- | --- | --- |
| 1 | Home | Signed-out home renders ([01](screenshots/01-home-signed-out.png)) | Pass, but lists 5 of 9 modules (QA-2) |
| 2 | Profile | Add a skill (Self-reported) | Pass |
| 3 | Profile | Evidence link `javascript:alert(1)` rejected with "Link must start with http:// or https://." ([02](screenshots/02-profile-invalid-evidence-link.png)) | Pass |
| 4 | Profile | Valid evidence, then edit to Demonstrated; after reload `/api/profile` shows `demonstrated`, 1 evidence | Pass |
| 5 | Experience | End date before start date rejected with "End date cannot be before the start date." (server 400) | Pass |
| 6 | Experience/Projects | Experience and a project linked to a skill persist after reload (`url`, `skillNames` saved) ([03](screenshots/03-experience-projects-after-reload.png)) | Pass |
| 7 | Interview | Empty state when there are no Unknown or evidence-free skills | Pass |
| 8 | Interview | Two questions; "I've used it" + example leads to a Self-reported + evidence proposal; "I don't have this skill" leads to a Confirmed-gap proposal | Pass |
| 9 | Interview | Accept changes only that skill (unknown to self-reported + evidence). Reject leaves the profile unchanged (Docker stays self-reported; no confirmed-gap written) ([04](screenshots/04-interview-after-accept-reject.png)) | Pass |
| 10 | Job Center | Add job; privacy notice shown | Pass |
| 11 | **Real AI: JD** | **Attempt 1/4.** `POST /api/jobs/{id}/extract-requirements` returned **200**. 5 validated suggestions; "1 suggestion was ignored because it was not found in the job description". Before selection the job had `requirements: []` ([05](screenshots/05-jd-real-openai-suggestions-unsaved.png)) | Pass |
| 12 | Job Center | Selected 4 of 5 and changed one importance to preferred. Exactly those 4 saved with the edited importance; the unselected one was not saved | Pass |
| 13 | Gap Analysis | Saved-job analysis runs, and every requirement shows as **Unknown** ([06](screenshots/06-saved-job-gap-all-unknown-name-mismatch.png)) | **Defect QA-1** |
| 14 | Gap Analysis | Manual target role: Demonstrated 1 / Self-reported 1 / Unknown 1. The missing skill is "Not in your profile", never a gap. Persists after reload | Pass |
| 15 | Portfolio | Deterministic suggestions say "unknown; this is not a confirmed gap". Exactly the 2 selected were saved after reload | Pass |
| 16 | Planner | 4 h of work against 1 h capacity rejected with "Selected work needs 4 hours; capacity is 1…". No plan saved | Pass (UX note QA-5) |
| 17 | Planner | 3 h/wk × 2 wk plan saved; one task split across two weeks; status change to `done` persists ([07](screenshots/07-planner-saved-plan.png)) | Pass |
| 18 | Applications | Add an application linked to the job (201). Persists (`targetJobId` set). Edit stage to interviewing persists. The `applied` filter hides it | Pass (a11y note QA-4) |
| 19 | **Real AI: resume** | **Attempt 2/4.** `POST /api/resume-import/extract` returned **200**. 9 proposals: 8 Demonstrated, each with a verbatim quote from the fictional resume; Git Self-reported with no quote; no Confirmed-gap option. Profile unchanged before saving ([08](screenshots/08-resume-real-openai-proposals-unsaved.png)) | Pass |
| 20 | Resume import | Kept 2 of 9. "Added 2 skills to your profile." Only React and Python were added, each with its quote as evidence | Pass |
| 21 | Gap Analysis | After adding Demonstrated "React", the saved job's "Experience with React" is still Unknown (4/4 Unknown) ([09](screenshots/09-saved-job-gap-react-demonstrated-still-unknown.png)) | **Defect QA-1 confirmed** |
| 22 | Access control | Unknown job id gets `404 not_found` for GET and for extract (refused before the provider is reached); a non-UUID gets 404; a `text/plain` POST gets `415` | Pass |
| 23 | Signed out | 7 data APIs and `POST /api/resume-import/extract` return 401; `/profile`, `/jobs`, `/applications` redirect | Pass |
| 24 | Narrow viewport | 375×812: `/jobs`, `/planner`, `/applications` have no horizontal overflow (`scrollWidth` 360 ≤ 375) ([10](screenshots/10-mobile-jobs.png), [11](screenshots/11-mobile-applications.png)) | Pass |
| 25 | Landmarks | Server HTML has one `<h1>` on all 12 routes and one `<main>` on 11 of them | `/jobs` has no `<main>` (QA-3) |
| 26 | Sign out | Returns to `/login`; `/api/me` gives 401 afterwards; protected page redirects | Pass |
| 27 | Login | Wrong password with a fictional address shows the generic "Email or password is incorrect." | Pass |

Browser console errors during the run were all from the deliberate negative checks above: 404, 400, 400, 404, 404, 404, 415, 401, 401. There was no unexpected application error.

### Real OpenAI usage

2 real extraction attempts, both successful. The owner authorized up to 4. The other 2 were deliberately not used, to preserve the shared demo quota. If the owner-reported 0/30 starting state is correct, the expected quota now is 2 of 30 globally and 2 of 8 for account A. **This session did not read the database**, so those counts are inferred, not verified.

## Findings

| ID | Severity | Owner | Finding | Evidence |
| --- | --- | --- | --- | --- |
| QA-1 | **medium** | B (JD extraction) | With the real provider, the requirement names it extracts are full phrases ("1+ year of experience with TypeScript", "Experience with React"). Saved-job Gap Analysis matches on exact `normalizeSkillName` (`trim().toLowerCase()`, `src/lib/profile.ts:64`), so real-AI requirements effectively never match profile skills and everything shows Unknown, even when the profile has a Demonstrated "React". Cause: the prompt asks for the name "as written" (`src/lib/jobRequirements.ts:83`). The fake provider returns short names, so CI did not catch this. Domain rules hold (Unknown, never a gap), but the main real-AI flow gives no useful matches. | Rows 13, 21; screenshots 06, 09 |
| QA-2 | low | A (app shell) | The signed-out home page lists 5 of 9 modules (no Job Center, Portfolio, Planner, Applications). | Row 1; fixed test-first on `p3/21a-home-modules` (see `evidence/p3/tdd/final-home-modules/`) |
| QA-3 | low | B | `/jobs` has no `<main>` landmark (the other 11 routes have one). | Row 25 |
| QA-4 | low | B | Applications: "Edit" fills the form at the top, but focus stays on the list button. Keyboard and screen-reader users are not moved to the form. | Row 18 |
| QA-5 | low | B | Planner: the capacity validation alert also contains a "Retry loading" button. | Row 16 |
| QA-6 | info | A (resume) / B (JD) | The privacy notices say "When real AI is enabled…" although production now uses the real provider. | Rows 10, 19 |
| QA-7 | info | B | Job Center, Gap Analysis saved jobs, Portfolio, Planner and Applications often stayed on "Loading…" past a 2–4 s wait on first load. Not measured precisely. | Rows 10–18 |

### Later findings and fixes (2026-12-15)

| ID | Severity | Owner | Finding | Status |
| --- | --- | --- | --- | --- |
| S1 (final-delivery review) | medium | A (resume) | Resume proposals were pre-selected (screenshot 08), so one click saved a planted Demonstrated claim. Found by the AI review of this branch, not by this QA run. | Fixed test-first: proposals start unselected (`evidence/p3/tdd/final-resume-opt-in/`). Local; not deployed and not re-run with the real provider |
| PR34-1 (Partner B, PR #34 comment) | medium | A (profile) | Following an internal link discarded an unsaved skill-edit draft without warning. Reported by Partner B from their own live verification; not reproduced in this QA run. | Fixed test-first: the profile page asks before same-site navigation when an edit, evidence or new skill name is typed but not saved, or when a save failed (`evidence/p3/tdd/final-skill-edit-drafts/`). Local; not deployed. **Not covered:** the browser Back/Forward buttons, Sign out, and a save that was still in flight at navigation and fails afterwards (review L1–L3, `evidence/p3/reviews/final-revise-resolutions.md`) |

Suggested direction for QA-1, for Partner B to decide: ask the model for a short canonical skill name, with the original phrase kept in `sourceQuote`, and add a real-output-shaped fixture test. Do not loosen the rule that missing means Unknown.

## Blockers (not faked)

- **Two-account isolation in the browser:** no second confirmed synthetic account. API-level isolation tests and the SQL RLS fixtures exist in the repo, but this run did not exercise user B in the browser.
- **Fresh sign-up email delivery and confirmation redirect:** not tested. Email confirmation stays enabled; it was neither disabled nor bypassed.

## Fixtures left in account A (all fictional, safe to delete)

Skills `QA1215 TypeScript`, `QA1215 SQL`, `QA1215 Docker`, `React`, `Python`; experience `QA1215 Software Intern`; project `QA1215 Demo Tracker`; job `QA1215 Junior Full-Stack Developer`; 2 portfolio recommendations; 1 plan; 1 application; Gap Analysis target role `QA1215 Target Role`. They were left in place because removing them needs another sign-in. The owner may delete them or keep them as demo data.
