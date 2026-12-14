# T6 — Playwright MCP browser check (Phase 10)

- **Date:** 2026-12-13
- **Server:** `CAREER_CENTER_BACKEND=memory LLM_PROVIDER=fake npx next dev --port 3200` (started for this check, stopped afterwards)
- **Browser:** Playwright MCP (`.mcp.json`), driven by role/label locators.
- **User:** fictional `alex.rivera@example.com` (dev sign-in, memory backend).

| Step | Action | Observed |
| --- | --- | --- |
| 1 | Sign in, add Docker (Unknown) and Go (Self-reported, no evidence) on Profile | Both listed |
| 2 | Nav → Interview | "Question 1 of 2 · status unknown", heading "Have you used Docker? …", four buttons: I've used it / I know a little / no example yet / I don't have this skill / Skip |
| 3 | I've used it | Follow-up heading "Describe one concrete example of using Docker…", "Your example" field, Save example / Back to the question (`t6-01-follow-up.png`) |
| 4 | Save example | Next question: Go (unproven) |
| 5 | I don't have this skill | "No more questions right now"; two proposals under "Waiting for your decision" (Docker: Self-reported + evidence; Go: Confirmed gap) |
| 6 | Reload the page | Both proposals still there (`t6-02-pending-after-reload.png`) |
| 7 | Accept Docker, Reject Go, nav → Profile | Docker: Self-reported with the example as evidence. Go: still Self-reported, no evidence, **not** a confirmed gap (`t6-03-profile-after-accept.png`) |

Raw snapshots and console logs stayed in `.playwright-mcp/` (gitignored scratch); only the three screenshots were copied here.
