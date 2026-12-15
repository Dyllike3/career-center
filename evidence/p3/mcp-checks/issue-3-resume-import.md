# Playwright MCP check — Issue #3 Resume Import

- **When:** 2026-12-12 ~17:08 PT, commit `c465d7a`, worktree `E:/career-center-wt/resume-import`
- **Server:** `CAREER_CENTER_BACKEND=memory LLM_PROVIDER=fake npx next dev -p 3200` (fake LLM; no paid calls)
- **Driver:** Playwright MCP tools in the writing Claude Code session (`browser_navigate`, `browser_fill_form`, `browser_type`, `browser_click`, `browser_snapshot`, `browser_take_screenshot`)
- **Data:** fictional resume `ALEX_RIVERA_RESUME` from `src/lib/fixtures/resumes.ts`

## Steps and observations

1. Opened `/login?next=/resume-import` and signed in as `mcp-check@example.com` with the dev form. Redirected to `/resume-import`.
2. Pasted the resume. The counter showed "336 / 50,000 characters". Clicked **Extract skills**.
3. The accessibility snapshot showed six proposal groups:
   - TypeScript, SQL, and React were proposed as Demonstrated, each with a verbatim evidence line.
   - Docker, Git, and Python were proposed as Self-reported with empty evidence.
   - The Status options were Demonstrated, Self-reported, and Unknown. There was no Confirmed gap option.
   - Screenshot: `issue3-01-proposals.png`.
4. Unticked **Docker** and clicked **Add selected skills to profile**. The status message read "Added 5 skills to your profile."
5. Opened `/profile`. It showed TypeScript, SQL, and React as Demonstrated with the quoted evidence, Git and Python as Self-reported, and **no Docker**. Screenshot: `issue3-02-profile-after-accept.png`.

## Notes

- The file input appears in the accessibility tree as a button named "Load a .txt or .md file (optional)". File loading is covered by a component test; it was not exercised through MCP.
- Next's route announcer shows up as an `alert` with the page title. This is why E2E locators filter by text (see the route-announcer note in skill V3).
