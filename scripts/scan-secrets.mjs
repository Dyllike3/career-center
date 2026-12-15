#!/usr/bin/env node
// Local and CI secret scan with no dependencies.
//   node scripts/scan-secrets.mjs --staged     scan the staged version of files (pre-commit)
//   node scripts/scan-secrets.mjs --tracked    scan every tracked file
//   node scripts/scan-secrets.mjs <file> ...   scan the given files
// Exit 1 if anything is found. The output names the file, line, and rule only;
// it never prints the matched text.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { scanFile } from "./secret-patterns.mjs";

const git = (args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const args = process.argv.slice(2);
let items; // [{ path, text }]

if (args[0] === "--staged") {
  const names = git(["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"])
    .split("\0")
    .filter(Boolean);
  items = names.map((path) => ({ path, text: git(["show", `:${path}`]) }));
} else if (args[0] === "--tracked") {
  const names = git(["ls-files", "-z"]).split("\0").filter(Boolean);
  // A tracked file may be deleted in the working tree, a broken symlink, or a submodule: skip it.
  items = names.flatMap((path) => {
    try {
      return [{ path, text: readFileSync(path, "utf8") }];
    } catch {
      return [];
    }
  });
} else if (args.length > 0) {
  items = args.map((path) => ({ path, text: readFileSync(path, "utf8") }));
} else {
  process.stderr.write("usage: scan-secrets.mjs --staged | --tracked | <file>...\n");
  process.exit(2);
}

const findings = items
  .filter(({ text }) => !text.includes("\0")) // skip binary files
  .flatMap(({ path, text }) => scanFile(path, text));

for (const f of findings) {
  process.stderr.write(`secret-scan: ${f.path}:${f.line} ${f.rule}\n`);
}
if (findings.length > 0) {
  process.stderr.write(
    `secret-scan: ${findings.length} finding(s). Remove the secret, or if it is a harmless fixture add "secret-scan:allow" to that line.\n`,
  );
  process.exit(1);
}
process.stdout.write(`secret-scan: ${items.length} file(s) clean\n`);
