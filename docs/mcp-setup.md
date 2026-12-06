# Playwright MCP Setup

Career Center uses the official **Playwright MCP server**
([microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp),
npm `@playwright/mcp`) so Claude Code can drive a real browser against the
running app: navigate, read the accessibility snapshot, click, type, and take
screenshots.

Documentation checked 2026-12-05:
- Playwright MCP README — Claude Code install is
  `claude mcp add playwright npx @playwright/mcp@latest`; requires Node 20+;
  browser is headed by default.
- Claude Code MCP docs (code.claude.com/docs/en/mcp) — `--scope project` writes
  `.mcp.json` at the repo root to be checked in; project servers need a one-time
  approval in an interactive session and show `⏸ Pending approval` until then.

## Configuration in this repo

Created with (Claude Code 2.1.332, from the repo root):

```bash
claude mcp add --scope project playwright -- npx -y @playwright/mcp@0.0.86 --browser chrome --isolated --output-dir .playwright-mcp
```

Resulting [`.mcp.json`](../.mcp.json):

```json
{
  "mcpServers": {
    "playwright": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@playwright/mcp@0.0.86", "--browser", "chrome",
               "--isolated", "--output-dir", ".playwright-mcp"],
      "env": {}
    }
  }
}
```

| Choice | Why |
| --- | --- |
| `--scope project` | Config is committed, so teammates/graders get the same server. |
| `@0.0.86` (pinned, not `@latest`) | Reproducible: everyone runs the same server version. |
| `-y` | `npx` installs without an interactive prompt (a stdio server has no TTY). |
| `--browser chrome` | Uses the installed Google Chrome (the documented default, made explicit). |
| `--isolated` | In-memory profile: each session starts with clean `localStorage`, and two sessions don't fight over a profile lock. |
| `--output-dir .playwright-mcp` | Screenshots land in the repo (gitignored); keepers get copied into `evidence/mcp/`. |

## Prerequisites

- Node.js 20+ (`node -v`), npm/npx on PATH
- Google Chrome installed (or change `--browser` to `msedge` / `chromium`;
  for `chromium` run `npx playwright install chromium`)
- Claude Code CLI or the Claude desktop app's Code tab

## Reproduce

1. Clone the repo and `npm install`.
2. Optional smoke check (no Claude Code needed):
   ```bash
   node scripts/mcp-handshake.mjs
   ```
   Expected: a `server:` line and `tools (25): browser_close, ... browser_wait_for`.
   (The first run is slower while `npx` downloads the package.)
3. Start Claude Code in the repo root (`claude`). Accept the workspace-trust
   dialog and approve the `playwright` server from `.mcp.json`.
4. Verify:
   ```bash
   claude mcp list          # playwright: ... ✔ Connected
   ```
   or `/mcp` inside a session.
5. Start the app (`npm run dev`) and ask Claude to use the Playwright MCP tools,
   e.g. *"Use the playwright MCP to open http://localhost:3000 and take a
   screenshot."*

## Verification log

| Date | Check | Result |
| --- | --- | --- |
| 2026-12-05 | `claude mcp add --scope project …` | `.mcp.json` written |
| 2026-12-05 | `claude mcp list` (before approval) | `playwright … ⏸ Pending approval (run 'claude' to approve)` — expected per docs |
| 2026-12-05 | `node scripts/mcp-handshake.mjs` | Server `Playwright 1.66.0-alpha-2026-11-18`, 25 tools — [log](../evidence/mcp/00-setup-handshake.log) |
| 2026-12-05 | `claude mcp list` from the CLI (after Skill V2) | `playwright … ⏸ Pending approval` — [log](../evidence/mcp/01-mcp-list.log). The CLI approval is still pending; the desktop app session lists the `mcp__playwright__*` tools |
| — | CLI approval, so `claude mcp list` shows `✔ Connected` | **Not done** (user step: run `claude` in the repo and approve `playwright`). The desktop app session used the server without it |
| 2026-12-06 | `mcp__playwright__*` tools used from a Claude Code session (desktop app, Code tab) | Working: 45 tool calls, all returned results — [tool-call log](../evidence/mcp/02-mcp-demo-tool-calls.md) |
| 2026-12-06 | End-to-end MCP demo against the app (profile → gap analysis → reload → removed skill) | Done — [walkthrough + screenshots](../evidence/mcp/README.md) |

## Reproduce the demo

The walkthrough recorded in [evidence/mcp/](../evidence/mcp/README.md) can be
repeated in any Claude Code session where the `playwright` server is
available:

1. `npm run dev` (http://localhost:3000).
2. Ask Claude, for example: *"Use the Playwright MCP tools to open
   http://localhost:3000, add four skills on the Career Profile (TypeScript
   with evidence marked Demonstrated, React Self-reported, Kubernetes
   Confirmed gap, SQL Unknown), then open Gap Analysis, enter the role
   Frontend Engineer with TypeScript, React, Kubernetes, SQL and Docker, and
   check each lands in the right category. Take screenshots."*
3. Expected: counts 1/1/1/2, and Docker in **Unknown** with the prompt
   "Do you have experience with Docker? Add it to your profile with
   evidence." Removing Kubernetes from the profile moves it from Confirmed gap
   to Unknown.
4. Screenshots land in `.playwright-mcp/` (gitignored). Copy the ones worth
   keeping into `evidence/mcp/screenshots/`. Render the tool calls with
   `node scripts/render-transcript.mjs <session.jsonl> <out.md> <fromISO> - "<title>" mcp__playwright__`.

Because of `--isolated`, the MCP browser starts with empty `localStorage`, so
the demo never sees your own profile data.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `⏸ Pending approval` in `claude mcp list` | Run `claude` in the repo, trust the folder, approve the server. To re-prompt: `claude mcp reset-project-choices`. |
| `claude: command not found` (Windows native install) | The CLI lives at `%USERPROFILE%\.local\bin\claude.exe`; add that folder to PATH or call it by full path. |
| `✘ Failed to connect` on Windows | `npx` is a `.cmd` shim. If Claude Code can't spawn it directly, re-add with a wrapper: `claude mcp add --scope project playwright -- cmd /c npx -y @playwright/mcp@0.0.86 ...` |
| Browser fails to launch / "chrome not found" | Install Chrome, or switch to `--browser msedge`, or `--browser chromium` plus `npx playwright install chromium`. |
| Profile lock errors with two sessions open | Keep `--isolated` (already set) or use distinct `--user-data-dir`s. |
| First call times out | First `npx` run downloads the package; retry, or pre-fetch with `node scripts/mcp-handshake.mjs`. |
| App not reachable from the browser | Make sure `npm run dev` is running and use `http://localhost:3000`. |
