# Evidence

Real artifacts from Claude Code sessions. Nothing here is edited or simulated;
each file notes when and how it was captured.

| Folder | Contents |
| --- | --- |
| `skill-v1/` | `/implement-feature` V1 run on T1: rendered session transcript, verbatim report, validation re-run, observations O1–O11, evidence-URL correction |
| `skill-v2/` | `/implement-feature` V2 run on T2: verbatim report, final validation pass, rendered session transcript, how each V2 change showed up |
| `mcp/` | Playwright MCP setup checks, the 45-call demo tool log, and 5 screenshots |

Naming: `NN-short-description.ext` in capture order. Do not include personal
resume data, credentials, or unrelated session content; redact before saving.

Transcripts are rendered from Claude Code's own session log
(`~/.claude/projects/<project>/<session-id>.jsonl`) by
`scripts/render-transcript.mjs`, which redacts email addresses, the home
directory and the OS username, and omits hidden model reasoning.
