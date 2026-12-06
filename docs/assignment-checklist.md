# Assignment Checklist — P3 Custom Skill & MCP Integration

Legend: ✅ done · 🟡 partial (see note) · ⬜ not started

Audited 2026-12-06 against the requirements below. (The original assignment
handout is not in the repo; this checklist, with its 50/35/15 weighting, is the
rubric the project has worked from.)

## Part 1 — Custom Skill (50%)

| Requirement | Status | Where |
| --- | --- | --- |
| Skill under `.claude/skills/` | ✅ | `.claude/skills/implement-feature/SKILL.md` (currently V2) |
| Metadata (name, description, argument hint) | ✅ | SKILL.md frontmatter (`name`, `description`, `argument-hint`, `disable-model-invocation`) |
| Clear instructions, constraints, expected behavior | ✅ | V2: hard constraints, 10 phases, report format, evidence step |
| V1 preserved | ✅ | `docs/skill-versions/v1/SKILL.md` (byte-identical to commit `47a2bce`) + git history |
| Tested on real task #1 (T1, with V1) | ✅ | User-typed `/implement-feature T1`; commit `68a0316`; `evidence/skill-v1/` |
| V1 observations recorded | ✅ | `docs/skill-iteration.md` (O1–O11), `evidence/skill-v1/README.md` |
| V2 based on real observations | ✅ | `docs/skill-versions/v2/SKILL.md`; changes C1–C8 each cite an observation in `docs/skill-iteration.md` |
| Tested on real task #2 (T2, with V2) | ✅ | User-typed `/implement-feature T2`; commit `a56046e`; `evidence/skill-v2/` |
| Screenshots / session logs of skill execution | ✅ | `evidence/skill-v1/01-session-transcript.md`, `evidence/skill-v2/03-session-transcript.md`, `evidence/mcp/screenshots/` |
| V1 vs V2 comparison | ✅ | `docs/skill-iteration.md` (with the same-session caveat) |

## Part 2 — MCP Integration (35%)

| Requirement | Status | Where |
| --- | --- | --- |
| Relevant MCP server chosen | ✅ | Playwright MCP (browser validation of the app) |
| Configured with `claude mcp add` | ✅ | `--scope project` → `.mcp.json` (`docs/mcp-setup.md`) |
| Server starts and lists tools | ✅ | `evidence/mcp/00-setup-handshake.log` |
| Connection verified inside Claude Code | ✅ | **Standalone CLI: `✔ Connected`** after re-approval on 2026-12-06: `claude mcp list` / `claude mcp get playwright` (`evidence/mcp/05-cli-mcp-connected.log`) and `/mcp` listing `✔ playwright 25 tools` (screenshot `evidence/mcp/screenshots/06-cli-mcp-connected.png`, taken by the user; text capture `evidence/mcp/06-cli-mcp-panel-text.txt`). **Desktop app: verified by use.** 45 successful `mcp__playwright__*` calls (`evidence/mcp/02-mcp-demo-tool-calls.md`), plus a live re-check after the CLI rejection (`evidence/mcp/04-desktop-session-live-check.md`). Before re-approval, the CLI showed `✘ Rejected` (`evidence/mcp/03-cli-status-rejected.log`); the diagnosis and fix are in `docs/mcp-setup.md` → "Desktop app vs standalone CLI" |
| Complete task demonstrated via MCP browser tools | ✅ | `evidence/mcp/README.md` walkthrough, 5 screenshots, tool-call log |
| Setup + reproduction documented | ✅ | `docs/mcp-setup.md` (setup, verification log, "Reproduce the demo", troubleshooting) |

## Part 3 — Retrospective (15%)

| Requirement | Status | Where |
| --- | --- | --- |
| How the skill changed the workflow | ✅ | `docs/retrospective.md` §1 |
| What MCP enabled | ✅ | `docs/retrospective.md` §2 |
| Next hooks / sub-agents / skills | ✅ | `docs/retrospective.md` §3 |
| Length 1–2 pages | ✅ | ~710 words; prints to 2 Letter pages at 11pt with 1" margins (measured with headless Chromium) |

## Product scope (T1, T2)

| Item | Status | Where |
| --- | --- | --- |
| T1 Career Profile, AC1–AC11 | ✅ | `evidence/skill-v1/02-acceptance-report.md` (URL wording corrected in `evidence/skill-v1/README.md`) |
| T2 Gap Analysis, AC1–AC10 | ✅ | `evidence/skill-v2/01-acceptance-report.md` |
| Validation (typecheck, lint, 74 unit, 4 e2e, build) | ✅ | `evidence/skill-v2/02-final-validation-output.txt` |

## Deliverable files

| File | Status |
| --- | --- |
| `README.md` | ✅ |
| `CLAUDE.md` | ✅ |
| `.claude/skills/implement-feature/SKILL.md` | ✅ V2 |
| `.mcp.json` | ✅ |
| `docs/project-vision.md` | ✅ |
| `docs/assignment-checklist.md` | ✅ (this file) |
| `docs/skill-versions/v1/SKILL.md` | ✅ |
| `docs/skill-versions/v2/SKILL.md` | ✅ |
| `docs/skill-iteration.md` | ✅ |
| `docs/mcp-setup.md` | ✅ |
| `docs/retrospective.md` | ✅ |
| `evidence/skill-v1/` | ✅ |
| `evidence/skill-v2/` | ✅ |
| `evidence/mcp/` | ✅ |

## Phases

| Phase | Status |
| --- | --- |
| 0 — Environment + init | ✅ |
| 1 — Foundation, task specs, Skill V1, MCP config | ✅ |
| 2 — Run V1 on T1, collect evidence | ✅ |
| 3 — Analyze V1, write V2 | ✅ |
| 4 — Run V2 on T2 + full Playwright MCP demo | ✅ |
| 5 — Review deliverables, retrospective | ✅ (CLI MCP re-approved and verified 2026-12-06) |

## Remaining before submission

- [x] Re-enable `playwright` in the CLI and capture `✔ Connected` (`evidence/mcp/05-cli-mcp-connected.log`, `06-cli-mcp-panel-text.txt`).
- [x] Screenshot of `/mcp` showing `✔ playwright 25 tools` (`evidence/mcp/screenshots/06-cli-mcp-connected.png`).
- [ ] (User) Push to GitHub when ready. Nothing has been pushed.
