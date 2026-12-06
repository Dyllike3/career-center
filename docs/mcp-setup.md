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
| — | Approval + `✔ Connected` in a Claude Code session | Pending (user step: run `claude` in the repo and approve) |
| — | End-to-end MCP demo against the app | Pending (Phase 4) |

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
