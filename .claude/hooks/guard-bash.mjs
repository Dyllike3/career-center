#!/usr/bin/env node
// PreToolUse hook (Bash): block commands the user must run or approve
// themselves (push, commits on main, history rewrites, skipping git hooks)
// and commands that would print secret files. Exit 2 = block.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
  process.exit(0);
}
const cmd = String(input.tool_input?.command ?? "");
if (!cmd) process.exit(0);

function block(reason) {
  process.stderr.write(`Blocked by guard-bash hook: ${reason}\n`);
  process.exit(2);
}

const checks = [
  [
    /\bgit\s+push\b/,
    "git push publishes to GitHub and needs the user's explicit approval — give the user the command instead.",
  ],
  [/--no-verify\b/, "skipping git hooks (--no-verify) is not allowed."],
  [
    /\bgit\s+push\b.*(--force|-f\b)|\bgit\s+reset\s+--hard\b|\bgit\s+rebase\b|\bgit\s+commit\b.*--amend\b|\bgit\s+filter-(branch|repo)\b/,
    "history-rewriting git commands (reset --hard, rebase, --amend, filter-branch) can destroy work or TDD history; ask the user.",
  ],
  [
    /\bgh\s+(pr|issue)\s+(create|merge|close|edit|comment)\b|\bgh\s+repo\s+edit\b/,
    "creating or changing GitHub issues/PRs/repo settings needs the user's approval.",
  ],
];
for (const [re, reason] of checks) if (re.test(cmd)) block(reason);

// Printing .env files would expose secrets (.env.example holds names only).
const reader = /\b(cat|type|more|less|head|tail|Get-Content|gc)\b([^|;&]*)/g;
for (const m of cmd.matchAll(reader)) {
  const files = m[2].match(/(^|[\s"'/\\])\.env[\w.-]*/g) ?? [];
  if (
    files.some(
      (f) =>
        !f
          .trim()
          .replace(/^["'/\\]/, "")
          .endsWith(".env.example"),
    )
  ) {
    block("printing .env files would expose secrets.");
  }
}

// Commits and merges directly on main are not allowed for new work.
if (/\bgit\s+(commit|merge)\b/.test(cmd)) {
  let branch = "";
  try {
    branch = execSync("git rev-parse --abbrev-ref HEAD", {
      cwd: input.cwd || process.cwd(),
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    /* not a repo: allow */
  }
  if (branch === "main" || branch === "master") {
    block(`you are on '${branch}'; commit new work on a feature branch (p3/<n>-<slug>).`);
  }
}
process.exit(0);
