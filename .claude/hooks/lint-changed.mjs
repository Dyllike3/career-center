#!/usr/bin/env node
// PostToolUse hook (Edit|Write|MultiEdit): quality gate. Runs ESLint on the
// file Claude just changed. Lint errors are fed back to Claude (exit 2) so it
// fixes them before moving on. Warnings and non-JS/TS files pass silently.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
  process.exit(0);
}
const file = input.tool_input?.file_path;
if (!file || !/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(file)) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const abs = path.resolve(root, file);
const rel = path.relative(root, abs).split(path.sep).join("/");
if (rel.startsWith("..") || /(^|\/)(node_modules|\.next)\//.test(rel) || !existsSync(abs)) {
  process.exit(0);
}
const eslint = path.join(root, "node_modules", "eslint", "bin", "eslint.js");
if (!existsSync(eslint)) process.exit(0);

const r = spawnSync(process.execPath, [eslint, "--no-warn-ignored", "--format", "stylish", abs], {
  cwd: root,
  encoding: "utf8",
  timeout: 60_000,
});
if (r.status === 1) {
  process.stderr.write(
    `ESLint errors in ${rel} (lint-changed hook) — fix before continuing:\n${r.stdout}`,
  );
  process.exit(2);
}
process.exit(0);
