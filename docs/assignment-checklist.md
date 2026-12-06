# Assignment Checklist — P3 Custom Skill & MCP Integration

Legend: ✅ done · 🟡 in progress / partial · ⬜ not started

## Part 1 — Custom Skill (50%)

| Requirement | Status | Where |
| --- | --- | --- |
| Skill under `.claude/skills/` | ✅ | `.claude/skills/implement-feature/SKILL.md` |
| Metadata (name, description, argument hint) | ✅ | SKILL.md frontmatter |
| Clear instructions, constraints, expected behavior | ✅ | SKILL.md (9 phases, hard constraints, report format) |
| V1 preserved | ✅ | `docs/skill-versions/v1/SKILL.md` + git history |
| Tested on real task #1 (T1, with V1) | ⬜ | `evidence/skill-v1/` |
| V1 observations recorded | ⬜ | `docs/skill-iteration.md` |
| V2 based on real observations | ⬜ | `docs/skill-versions/v2/SKILL.md` |
| Tested on real task #2 (T2, with V2) | ⬜ | `evidence/skill-v2/` |
| Screenshots / session logs of skill execution | ⬜ | `evidence/skill-v1/`, `evidence/skill-v2/` |

## Part 2 — MCP Integration (35%)

| Requirement | Status | Where |
| --- | --- | --- |
| Relevant MCP server chosen | ✅ | Playwright MCP (browser validation of the app) |
| Configured with `claude mcp add` | ✅ | `--scope project` → `.mcp.json` |
| Server starts and lists tools | ✅ | `evidence/mcp/00-setup-handshake.log` |
| Connection verified inside Claude Code (`✔ Connected` / `/mcp`) | ⬜ | Needs user approval of project server |
| Complete task demonstrated via MCP browser tools | ⬜ | Phase 4, `evidence/mcp/` |
| Setup + reproduction documented | ✅ | `docs/mcp-setup.md` |

## Part 3 — Retrospective (15%)

| Requirement | Status | Where |
| --- | --- | --- |
| How the skill changed the workflow | ⬜ | `docs/retrospective.md` |
| What MCP enabled | ⬜ | `docs/retrospective.md` |
| Next hooks / sub-agents / skills | ⬜ | `docs/retrospective.md` |

## Deliverable files

| File | Status |
| --- | --- |
| `README.md` | ✅ (update as tasks land) |
| `CLAUDE.md` | ✅ |
| `.claude/skills/implement-feature/SKILL.md` | ✅ V1 |
| `.mcp.json` | ✅ |
| `docs/project-vision.md` | ✅ |
| `docs/assignment-checklist.md` | ✅ (this file) |
| `docs/skill-versions/v1/SKILL.md` | ✅ |
| `docs/skill-versions/v2/SKILL.md` | ⬜ Phase 3 |
| `docs/skill-iteration.md` | 🟡 skeleton |
| `docs/mcp-setup.md` | ✅ (verification rows pending) |
| `docs/retrospective.md` | ⬜ stub |
| `evidence/skill-v1/` | ⬜ |
| `evidence/skill-v2/` | ⬜ |
| `evidence/mcp/` | 🟡 setup log only |

## Phases

| Phase | Status |
| --- | --- |
| 0 — Environment + init | ✅ |
| 1 — Foundation, task specs, Skill V1, MCP config | ✅ (awaiting review) |
| 2 — Run V1 on T1, collect evidence | ⬜ |
| 3 — Analyze V1, write V2 | ⬜ |
| 4 — Run V2 on T2 + full Playwright MCP demo | ⬜ |
| 5 — Review deliverables, retrospective | ⬜ |
