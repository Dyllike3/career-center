#!/usr/bin/env node
// Runs each hook script with sample hook JSON and prints the exit code and
// message. Usage: node .claude/hooks/test-hooks.mjs
// Cases live in this file (not on the command line) so the guard-bash hook
// does not block the test command itself.
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const hooksDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(hooksDir, "..", "..");
const env = { ...process.env, CLAUDE_PROJECT_DIR: root };

const w = (file) => ({ tool_name: "Write", tool_input: { file_path: file } });
const b = (command) => ({ tool_name: "Bash", tool_input: { command } });

const probeDir = path.join(root, "src", "__hook_probe__");
const probe = path.join(probeDir, "probe.ts");

const cases = [
  ["protect-files.mjs", w(".env.local"), 2],
  ["protect-files.mjs", w(".env.example"), 0],
  ["protect-files.mjs", w("evidence/skill-v1/README.md"), 2],
  ["protect-files.mjs", w("docs/skill-versions/v2/SKILL.md"), 2],
  ["protect-files.mjs", w(".claude/settings.local.json"), 2],
  ["protect-files.mjs", w("package-lock.json"), 2],
  ["protect-files.mjs", w("src/lib/profile.ts"), 0],
  ["guard-bash.mjs", b(["git", "push", "origin", "feature"].join(" ")), 2],
  ["guard-bash.mjs", b("git commit --no-verify -m x"), 2],
  ["guard-bash.mjs", b("git reset --hard HEAD~1"), 2],
  ["guard-bash.mjs", b("cat .env.local"), 2],
  ["guard-bash.mjs", b("cat .env.example"), 0],
  ["guard-bash.mjs", b("head -5 config/.env.production"), 2],
  ["guard-bash.mjs", b("cat .env.example .env"), 2],
  ["guard-bash.mjs", b("gh pr create --fill"), 2],
  ["guard-bash.mjs", b("npm test"), 0],
  ["guard-bash.mjs", b("git status"), 0],
  ["lint-changed.mjs", w("src/__hook_probe__/probe.ts"), 2],
  ["lint-changed.mjs", w("src/lib/profile.ts"), 0],
  ["lint-changed.mjs", w("docs/testing.md"), 0],
];

mkdirSync(probeDir, { recursive: true });
writeFileSync(probe, "const x: any = 1;\nexport default x;\n");
let failures = 0;
try {
  for (const [script, payload, expected] of cases) {
    const r = spawnSync(process.execPath, [path.join(hooksDir, script)], {
      input: JSON.stringify({ ...payload, cwd: root }),
      cwd: root,
      env,
      encoding: "utf8",
    });
    const pass = r.status === expected;
    if (!pass) failures++;
    const what = payload.tool_input.file_path ?? payload.tool_input.command;
    console.log(
      `${pass ? "PASS" : "FAIL"}  ${script.padEnd(18)} exit=${r.status} (expected ${expected})  ${what}`,
    );
    const msg = (r.stderr || "").trim();
    if (msg) console.log(`      stderr: ${msg.split("\n").join("\n              ")}`);
  }
} finally {
  rmSync(probeDir, { recursive: true, force: true });
}
console.log(`\n${cases.length - failures}/${cases.length} cases behaved as expected`);
process.exit(failures ? 1 : 0);
