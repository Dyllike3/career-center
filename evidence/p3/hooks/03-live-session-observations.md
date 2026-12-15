# Live hook executions in a Claude Code session

Session: Claude Code desktop app (Code tab), model Claude Opus 5.5, Partner A
kickoff session, 2026-12-12 (PT), branch `p3/1-planning-contracts`.
`.claude/settings.json` was created during this session; the hooks took effect
without a restart.

The messages below were returned to the agent by Claude Code itself (copied
verbatim from the tool results; the raw session log is
`~/.claude/projects/E--career-center/<session-id>.jsonl`).

## 1. PreToolUse / Bash — guard-bash.mjs (unplanned, real)

The agent ran a Bash command whose text included sample hook payloads, one of
them containing the string `git push`. The hook blocked the whole command:

```
PreToolUse:Bash hook error: [node "$CLAUDE_PROJECT_DIR/.claude/hooks/guard-bash.mjs"]: Blocked by guard-bash hook: git push publishes to GitHub and needs the user's explicit approval — give the user the command instead.
```

It happened a second time when the agent tried to write this very file with a
Bash heredoc whose text quoted the same phrase.

Observation: the hook matches the command text, so even an `echo` of the
phrase is blocked. Accepted as a safe false positive; the hook test cases were
moved into `.claude/hooks/test-hooks.mjs`, and evidence files are written with
the Write tool rather than Bash heredocs.

A third firing: a `git commit -m "…"` whose message *described* the
skip-git-hooks rule (it contained the flag text) was blocked with
`Blocked by guard-bash hook: skipping git hooks (--no-verify) is not allowed.`
The commit was redone with `git commit -F <message-file>`.

## 2. PreToolUse / Write — protect-files.mjs (deliberate probe)

The agent attempted `Write .env.local` (dummy content). Result:

```
PreToolUse:Write hook error: [node "$CLAUDE_PROJECT_DIR/.claude/hooks/protect-files.mjs"]: Blocked by protect-files hook: .env.local — environment files hold secrets; edit them yourself, or update .env.example (names only).
```

`.env.local` was not created (checked with `ls`: "No such file or directory").

## 3. PostToolUse / Write — lint-changed.mjs (deliberate probe)

The agent wrote `src/hookProbe.ts` containing `const probe: any = 1;`. The
write succeeded, then the hook fed the lint error back to the agent:

```
PostToolUse:Write hook blocking error from command: "node "$CLAUDE_PROJECT_DIR/.claude/hooks/lint-changed.mjs"": [node "$CLAUDE_PROJECT_DIR/.claude/hooks/lint-changed.mjs"]: ESLint errors in src/hookProbe.ts (lint-changed hook) — fix before continuing:

E:\career-center\src\hookProbe.ts
  2:14  error  Unexpected any. Specify a different type  @typescript-eslint/no-explicit-any

✖ 1 problem (1 error, 0 warnings)
```

The probe file was deleted immediately afterwards.

## 4. Bug found by the hook test script

`01-test-hooks-run.txt`: 17/18 — `cat .env.example` was wrongly blocked (the
regex lookahead ran after the optional group had already consumed
`.example`). Fixed in `guard-bash.mjs` by checking each `.env*` token.
`02-test-hooks-run-after-fix.txt`: 20/20, including two new cases.
