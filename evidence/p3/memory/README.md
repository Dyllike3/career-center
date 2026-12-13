# Auto-memory evidence (Partner A)

| File | What | When / how captured |
| --- | --- | --- |
| `01-memory-snapshot-kickoff.txt` | Listing and contents of Partner A's auto-memory directory after the kickoff session created its first three memories (`p3-partner-split`, `p3-deadline-and-approvals`, `p3-environment-limits`) and the `MEMORY.md` index. | 2026-12-12, copied with `ls`/`cat` from `~/.claude/projects/E--career-center/memory/` by the agent in the same session. |

## What this shows and what it doesn't

- It shows memories that Claude Code wrote during real work, in the location
  Claude Code loads at the start of every session in this project.
- It does **not** yet show a *later* session using them. To capture that:
  open a new Claude Code session in `E:\career-center`, ask e.g.
  "Can you push my branch and open the PR?" or "Should you build the Job
  Center?", and save the reply (it should cite the approval/ownership memory)
  as `02-recall-in-new-session.md` together with the session id.
- The memories are personal to Partner A and stay out of git; only this
  sanitized copy is committed. They contain no secrets or resume data.
