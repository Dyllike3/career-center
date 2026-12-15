#!/usr/bin/env node
// PreToolUse hook (Edit|Write|MultiEdit|NotebookEdit): block edits to
// secrets, personal settings, archived homework evidence, and the lockfile.
// Exit 2 + stderr = block and tell Claude why. Exit 0 = allow.
import { readFileSync } from "node:fs";
import path from "node:path";

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
  process.exit(0); // never break the session on malformed input
}

const ti = input.tool_input ?? {};
const raw = ti.file_path ?? ti.notebook_path ?? ti.path ?? "";
if (!raw) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const rel = path.relative(root, path.resolve(root, raw)).split(path.sep).join("/");
const base = path.posix.basename(rel).toLowerCase();

const rules = [
  [
    () => /^\.env(\..*)?$/.test(base) && base !== ".env.example",
    "environment files hold secrets; edit them yourself, or update .env.example (names only)",
  ],
  [
    () => /\.(pem|key|p12|pfx)$/.test(base) || /^id_(rsa|ed25519)/.test(base),
    "key/certificate files must never be written by Claude",
  ],
  [
    () => rel === ".claude/settings.local.json",
    "personal Claude Code settings are machine-specific and must not be edited by the agent",
  ],
  [
    () => /^evidence\/(skill-v1|skill-v2|mcp)\//.test(rel),
    "homework evidence is historical and must not be modified; put new evidence under evidence/p3/",
  ],
  [
    () => /^docs\/skill-versions\/v[12]\//.test(rel),
    "archived skill versions are preserved as-is; add a new version folder instead",
  ],
  [
    () => base === "package-lock.json",
    "change the lockfile through npm install/uninstall, not by editing it",
  ],
];

for (const [test, reason] of rules) {
  if (test()) {
    process.stderr.write(`Blocked by protect-files hook: ${rel} — ${reason}.\n`);
    process.exit(2);
  }
}
process.exit(0);
