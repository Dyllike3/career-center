# Claude Code Workflow

How this project uses Claude Code. Evidence for each item is under
`evidence/p3/` (see `evidence/p3/README.md`).

## Skills (`.claude/skills/`)

| Skill | Owner | Use |
| --- | --- | --- |
| `/implement-feature <task-id>` | A | End-to-end feature workflow: spec → branch/worktree → TDD (RED/GREEN/REFACTOR commits) → validation → security check → acceptance report → evidence. V1/V2 archived in `docs/skill-versions/`; current is **V3**. User-invoked only (`disable-model-invocation: true`). |
| `/review-pr` V3 (defined; fresh invocation unverified) | B | Independent PR review. |

Skill changes follow the homework process: record real observations in
`docs/skill-iteration.md`, archive the previous version under
`docs/skill-versions/vN/`, then edit.

## Hooks (`.claude/settings.json`, scripts in `.claude/hooks/`)

| Event | Matcher | Script | Purpose |
| --- | --- | --- | --- |
| PreToolUse | `Edit\|Write\|MultiEdit\|NotebookEdit` | `protect-files.mjs` | Blocks edits to secrets (`.env*`, keys), `.claude/settings.local.json`, archived homework evidence and skill versions, and `package-lock.json` (change it via npm). |
| PreToolUse | `Bash` | `guard-bash.mjs` | Blocks `git push`, commits/merges on `main`, `--no-verify`, force/hard-reset style history rewrites, and commands that print `.env` files. Push/merge need the user's approval, so the user runs them. |
| PostToolUse | `Edit\|Write\|MultiEdit` | `lint-changed.mjs` | Quality gate: runs ESLint on the changed `.ts/.tsx/.js/.jsx/.mjs/.cjs` file and feeds errors back to Claude (exit 2). |

**Known limits (PR 1 review, R2–R4 and L3–L6):** these hooks guard against
accidents. They are not a security boundary.
- `protect-files` runs only on Claude's edit tools (Edit, Write, MultiEdit,
  NotebookEdit). A shell command (`sed -i`, `>`, `cp`,
  `git checkout <rev> -- path`) can still write a protected path.
- It matches paths case-sensitively.
- It does not cover sibling worktree paths.
- `guard-bash` matches text patterns, so it has false positives and misses
  variants:
  - quoted text such as "git push" inside a commit message or script is blocked;
  - `git -C <dir>` and `git -c k=v` variants are missed;
  - switching to `main` and committing in the same command is missed;
  - `git restore` and `git clean` are not blocked.
- Its `.env` read check covers only simple `cat`-style reads.
- The hooks do not protect `.claude/settings.json` or `.claude/hooks/` from
  edits (pending the user's decision).

Pushes, merges, and secrets stay controlled by human approval and by the
permission prompts. A git-level secrets scan (`.githooks/pre-commit`, enabled with
`git config core.hooksPath .githooks`) and CI jobs add a second layer; see `docs/ci-cd.md`.

Hooks are plain Node scripts with no dependencies, read the hook JSON from
stdin, and finish in a few seconds. Blocking hooks exit with code 2 and a
reason on stderr. To test a hook by hand:

```
echo '{"tool_name":"Write","tool_input":{"file_path":".env.local"}}' | node .claude/hooks/protect-files.mjs; echo "exit=$?"
```

## Memory

- **Project memory (shared, in git):** `CLAUDE.md` + the modules it `@imports`.
  Changes are reviewed like code; the Git history of `CLAUDE.md` shows how the
  rules evolved from the homework to P3.
- **Auto-memory (personal, not in git):** Claude Code stores facts it learns
  in `~/.claude/projects/<project>/memory/` (one file per fact plus a
  `MEMORY.md` index loaded each session). We use it for things that are true
  for one partner's sessions but don't belong in the repo — e.g. which
  approvals the user has given, partner split reminders, local machine limits.
  Each partner's auto-memory is their own.
- **Evidence:** `evidence/p3/memory/` holds dated, sanitized listings of
  memory files and examples of a later session recalling them. The existence
  of this document is not evidence of auto-memory use.
- Never put secrets, credentials, or real resume content in either kind of memory.

## MCP (`.mcp.json`)

Playwright MCP (`@playwright/mcp@0.0.86`, Chrome, isolated, output to
`.playwright-mcp/`). Approve it once per machine (`enabledMcpjsonServers` in
your own `.claude/settings.local.json`). Used for agent-driven browser checks
of UI features; keep only curated screenshots in `evidence/p3/`.

## Agents and reviews

- **Writer/reviewer:** WRITE → REVIEW → REVISE → HUMAN REVIEW (course
  workflow; details in `conventions.md`). The writing session never reviews
  its own PR. Reviews run in a separate context (a fresh session, or a
  sub-agent given only the diff and the spec), use the C.L.E.A.R. headings
  (Context, Logic, Evidence, Architecture, Risk), are kept verbatim in
  `evidence/p3/reviews/`, and are pasted into the PR. The other partner's
  human review is always the last step.
- Custom reviewer/security definitions in `.claude/agents/` are delivered on B's review-skill branch and integrated. Original Claude simulations are preserved; fresh registration/invocation remains unverified. Codex separate reviewer contexts are not Claude custom-agent use.

## Worktrees

Parallel features run in sibling worktrees:

```
git worktree add ../career-center-wt/<slug> -b p3/<n>-<slug> <base-branch>
cd ../career-center-wt/<slug> && npm ci
```

Each worktree gets its own Claude Code session. Log the commands and branch
names in `evidence/p3/worktrees/`. Remove with `git worktree remove` after the
branch is merged.
