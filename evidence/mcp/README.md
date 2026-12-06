# Evidence: Playwright MCP

| File | What | Captured |
| --- | --- | --- |
| `00-setup-handshake.log` | `node scripts/mcp-handshake.mjs`: server starts, 25 tools listed | 2026-12-05 |
| `01-mcp-list.log` | `claude mcp list` from the CLI: `playwright` is `⏸ Pending approval` there (the CLI's project-server approval was never given; the desktop app session used the tools anyway) | 2026-12-05 |
| `02-mcp-demo-tool-calls.md` | All 45 `mcp__playwright__*` tool calls from the demo, with their results (the Playwright code each one ran, snapshots and find results), rendered from the session JSONL with `node scripts/render-transcript.mjs … mcp__playwright__` | 2026-12-06, 22:39–22:40Z |
| `03-cli-status-rejected.log` | `claude mcp list`, `claude mcp get playwright` and the gitignored `.claude/settings.local.json` from the CLI: `playwright` is `✘ Rejected` (disabled for this project at 15:04 local). Resolved later, see `05` and `06` | 2026-12-06 15:07 local |
| `04-desktop-session-live-check.md` | Two `mcp__playwright__*` calls (`browser_navigate` about:blank, `browser_close`) from the same desktop session **after** the CLI rejection; both succeeded. Shows the session's existing connection still works | 2026-12-06 23:08Z (15:08 local) |
| `05-cli-mcp-connected.log` | After re-approval: `claude mcp list` and `claude mcp get playwright` show **`playwright … ✔ Connected`**; `.claude/settings.local.json` now holds `enabledMcpjsonServers: ["playwright"]` | 2026-12-06 15:49 local |
| `06-cli-mcp-panel-text.txt` | Text of the CLI's `/mcp` panel (`✔ playwright 25 tools`), read from the app's Terminal panel with `read_terminal`. A text capture of the same screen as `screenshots/06` | 2026-12-06 ~15:47 local |
| `screenshots/01-home.png` | Home page with both module links | 2026-12-06, by `browser_take_screenshot` |
| `screenshots/02-profile-four-statuses.png` | Career Profile with one skill per status: TypeScript Demonstrated (1 evidence item with link), React Self-reported, Kubernetes Confirmed gap, SQL Unknown | 2026-12-06 |
| `screenshots/03-gap-analysis-results.png` | Gap Analysis for "Frontend Engineer" with TypeScript, react, Kubernetes, SQL, Docker. Counts 1/1/1/2; Docker (not in the profile) is in Unknown; the duplicate " docker " is rejected with a message | 2026-12-06 |
| `screenshots/04-gap-analysis-after-reload.png` | Same page after `browser_navigate` to it again: role, requirements and results persisted | 2026-12-06 |
| `screenshots/05-removed-skill-becomes-unknown.png` | After removing Kubernetes from the profile: it moves from Confirmed gap to Unknown with a clarification prompt, and the Confirmed gap count is 0 | 2026-12-06 |
| `screenshots/06-cli-mcp-connected.png` | The standalone CLI's `/mcp` panel after re-approval: Project MCPs (`E:\career-center\.mcp.json`) → `✔ playwright 25 tools`. Taken by the user with the Windows screenshot tool (saved as `cli-mcp-connected.png`, renamed to match the folder's numbering) | 2026-12-06 15:48 local |

## Demo walkthrough (what the tools actually did)

Run during Skill V2's Phase 9 against `npm run dev` on http://localhost:3000.
The browser was the MCP server's own isolated Chrome profile, so it started
with empty `localStorage`.

1. `browser_navigate` → `/`, `browser_snapshot`, screenshot 01.
2. `browser_click` "Career Profile" → `/profile` (snapshot: "No skills yet").
3. Four rounds of `browser_fill_form` (Skill name + Status) and `browser_click`
   "Add skill": TypeScript/Self-reported, React/Self-reported,
   Kubernetes/Confirmed gap, SQL/Unknown.
4. `browser_fill_form` evidence for TypeScript (description + link), click
   "Add evidence", click "Edit TypeScript". The snapshot showed "Demonstrated"
   now enabled in the edit form (it was disabled while there was no evidence).
   `browser_select_option` Demonstrated, click Save. Screenshot 02;
   `browser_find` confirmed the four badges.
5. Click "← Career Center", then "Gap Analysis".
6. `browser_type` Role name "Frontend Engineer"; `browser_type` with submit
   for TypeScript, react, Kubernetes, SQL, Docker, and " docker ".
7. `browser_snapshot` of the page:
   - Summary: Demonstrated 1, Self-reported 1, Confirmed gap 1, Unknown 2.
   - Groups: TypeScript → Demonstrated; react → Self-reported;
     Kubernetes → Confirmed gap; SQL → Unknown ("Profile: Unknown");
     Docker → Unknown ("Not in your profile").
   - The alert read `"Docker" is already a requirement.`
   - Needs clarification held three prompts (React, SQL, Docker).

   Screenshot 03.
8. `browser_navigate` to `/gap-analysis` again (reload): everything persisted.
   Screenshot 04. `browser_console_messages` (level warning, all): 0 errors,
   0 warnings.
9. Click "Career Profile", click "Remove Kubernetes", navigate back. Kubernetes
   is now Unknown, "Not in your profile", with a prompt; Confirmed gap shows
   "None" and a count of 0. Screenshot 05. `browser_close`.

What this verifies: all four categories are assigned correctly, and missing
information is never treated as a confirmed gap. Kubernetes is a Confirmed gap
only while the user has explicitly said so in the profile.
