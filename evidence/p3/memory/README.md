# Auto-memory evidence (Partner A)

| File | What | When / how captured |
| --- | --- | --- |
| `01-memory-snapshot-kickoff.txt` | Listing and contents of Partner A's auto-memory directory after the kickoff session created its first three memories (`p3-partner-split`, `p3-deadline-and-approvals`, `p3-environment-limits`) and the `MEMORY.md` index. | 2026-12-12, copied with `ls`/`cat` from `~/.claude/projects/E--career-center/memory/` by the agent in the same session. |
| `02-recall-2026-12-13.md` | A later session (`7015c6de…`, 2026-12-13) loaded the kickoff memories, read them in its first command, and acted on them. It also records that worktree sessions share the memory directory. | 2026-12-13, written from the session's rendered transcript (`../skills/T6/transcript.md`). |
| `03-memory-snapshot-2026-12-13.txt` | Memory directory at the end of that session: the kickoff memories, the updated approvals memory, and the new `p3-branch-stack`. | 2026-12-13, `ls`/`cat` by the agent in the same session. |

## What this shows and what it doesn't

- It shows memories that Claude Code wrote during real work, in the location
  Claude Code loads at the start of every session in this project.
- `02-recall-2026-12-13.md` shows a later session using them. An extra,
  optional check that only the user can run:
  open a new Claude Code session in `E:\career-center`, ask e.g.
  "Can you push my branch and open the PR?" or "Should you build the Job
  Center?", and save the reply (it should cite the approval/ownership memory)
  as `04-recall-in-new-session.md` together with the session id.
- The memories are personal to Partner A and stay out of git; only this
  sanitized copy is committed. They contain no secrets or resume data.
