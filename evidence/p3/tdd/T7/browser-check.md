# T7 browser check (Playwright MCP), 2026-12-13

- **Commit:** `bdce511` on `p3/6-experiences-projects`.
- **Server:** `next dev -p 3201`, with `CAREER_CENTER_BACKEND=memory` and `LLM_PROVIDER=fake`.
- **Tool:** Playwright MCP, driven by Claude Code in Partner A's session.
- **Account:** the fictional dev account `alex.rivera@example.com` (memory backend, no real account).

| Step | Observed |
| --- | --- |
| Open `/experience` signed out | Redirected to `/login?next=%2Fexperience`; after sign-in, back on `/experience`. Nav shows "Experience & Projects". |
| Add skill "TypeScript" on `/profile` | Shown as Unknown, no evidence. |
| Add an experience with end 2025-06-01 before start 2025-08-31 | Server answered 400. The field message "End date cannot be before the start date." appeared under End date and the input was kept. The browser console logged the 400 response; there was no other error. |
| Fix the dates, add "Software Engineering Intern · Example Corp" | Listed with "2025-06-01 – 2025-08-31". |
| Add project "Portfolio site", link https://example.com/portfolio, tick TypeScript | Listed with "Skills: TypeScript". |
| Reload `/experience` | Both records still there (server-side storage). |
| `/profile` after linking | TypeScript still **Unknown, "No evidence yet."** Linking did not change the skill (AC4). |
| Remove TypeScript from the profile, then edit only the project's description | Saved. The project kept "Skills: TypeScript" and the hint now reads "Add skills to your profile to link them here." This is the review L1 fix; before it, this edit returned 400. |

Screenshot: [`t7-01-edit-keeps-stale-link.png`](t7-01-edit-keeps-stale-link.png). It shows the final state of the page. The
date inputs' placeholder (年/月/日) comes from the browser's locale.

Not checked in the browser: delete flows (covered by component and route tests), and the Supabase backend (#5, no credentials).
