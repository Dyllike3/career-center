#!/usr/bin/env node
// Runs `prettier --check` only on files changed since a base ref, so the
// repository can adopt Prettier without reformatting every existing file at once.
//   BASE_REF=<sha-or-ref> node scripts/format-check-changed.mjs
// Default base: origin/main (merge-base). The whole-repo format is a later,
// separate `style:` commit once the stacked PRs have merged (see docs/ci-cd.md).
import { execFileSync } from "node:child_process";

let base = process.env.BASE_REF || "origin/main";
// A push that creates a branch reports an all-zero "before" sha; compare with the parent instead.
if (/^0+$/.test(base)) base = "HEAD~1";
const out = execFileSync(
  "git",
  ["diff", "--name-only", "--diff-filter=ACMR", "-z", `${base}...HEAD`],
  { encoding: "utf8" },
);
const exts = /\.(?:ts|tsx|js|jsx|mjs|cjs|json|yml|yaml|css)$/;
const files = out
  .split("\0")
  .filter(Boolean)
  .filter((f) => exts.test(f) && f !== "package-lock.json");

if (files.length === 0) {
  console.log("format-check: no changed files to check");
  process.exit(0);
}
console.log(`format-check: ${files.length} changed file(s) against ${base}`);
try {
  execFileSync("npx", ["prettier", "--check", "--ignore-unknown", ...files], { stdio: "inherit" });
} catch {
  process.exit(1);
}
