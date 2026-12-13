// End-to-end tests for scripts/scan-secrets.mjs and scripts/format-check-changed.mjs,
// run against throwaway git repositories. Fake secrets are assembled at runtime.
import { execFileSync, spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const SCAN = resolve(__dirname, "scan-secrets.mjs");
const FORMAT = resolve(__dirname, "format-check-changed.mjs");
const ROOT = resolve(__dirname, "..");
const token = () => "gh" + "p_" + "a1B2c3D4e5F6g7H8i9J0kLmNoPqRsTuVwXyZ".slice(0, 36);

let dir;
const git = (...args) =>
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], {
    cwd: dir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
const run = (script, args = [], env = {}) =>
  spawnSync("node", [script, ...args], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "cc-cli-"));
  git("init", "-q");
  writeFileSync(join(dir, "README.md"), "hello\n");
  git("add", "-A");
  git("commit", "-q", "-m", "init");
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("scan-secrets.mjs", () => {
  it("--staged blocks a staged secret in a file name with spaces and never prints it", () => {
    writeFileSync(join(dir, "my file.ts"), `export const t = "${token()}";\n`);
    git("add", "my file.ts");
    const r = run(SCAN, ["--staged"]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("my file.ts:1 GitHub token");
    expect(r.stderr + r.stdout).not.toContain(token());
  });

  it("--staged ignores an unstaged secret and passes clean content", () => {
    writeFileSync(join(dir, "ok.ts"), "export const a = 1;\n");
    git("add", "ok.ts");
    writeFileSync(join(dir, "later.ts"), `const t = "${token()}";\n`); // never staged
    expect(run(SCAN, ["--staged"]).status).toBe(0);
  });

  it("--staged blocks a staged .env.local even if its content looks harmless", () => {
    writeFileSync(join(dir, ".env.local"), "A=b\n");
    git("add", "-f", ".env.local");
    const r = run(SCAN, ["--staged"]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("Environment file must not be committed");
  });

  it("--tracked skips binary files and survives a tracked file deleted from disk", () => {
    writeFileSync(join(dir, "bin.dat"), Buffer.from([0, 1, 2, 0, ...Buffer.from(token())]));
    writeFileSync(join(dir, "gone.ts"), "x\n");
    git("add", "-A");
    git("commit", "-q", "-m", "more");
    unlinkSync(join(dir, "gone.ts"));
    const r = run(SCAN, ["--tracked"]);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("clean");
  });

  it("--tracked finds a committed secret, and no arguments is a usage error", () => {
    writeFileSync(join(dir, "leak.ts"), `const t = "${token()}";\n`);
    git("add", "-A");
    git("commit", "-q", "-m", "leak");
    expect(run(SCAN, ["--tracked"]).status).toBe(1);
    expect(run(SCAN, []).status).toBe(2);
  });
});

describe("format-check-changed.mjs", () => {
  beforeEach(() => {
    symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"));
    copyFileSync(join(ROOT, ".prettierrc.json"), join(dir, ".prettierrc.json"));
    git("add", ".prettierrc.json");
    git("commit", "-q", "-m", "config");
  });
  const base = () => git("rev-parse", "HEAD").trim();

  it("passes when nothing relevant changed (and ignores package-lock.json and Markdown)", () => {
    const b = base();
    writeFileSync(join(dir, "notes.md"), "#   not   formatted\n");
    writeFileSync(join(dir, "package-lock.json"), "{ }\n");
    git("add", "-A");
    git("commit", "-q", "-m", "docs");
    const r = run(FORMAT, [], { BASE_REF: b });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("no changed files");
  });

  it("fails on an unformatted changed file whose name has spaces, passes once formatted", () => {
    const b = base();
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "src", "has space.ts"), "export const   x =   {a:1}\n");
    git("add", "-A");
    git("commit", "-q", "-m", "ugly");
    expect(run(FORMAT, [], { BASE_REF: b }).status).toBe(1);
    writeFileSync(join(dir, "src", "has space.ts"), "export const x = { a: 1 };\n");
    git("add", "-A");
    git("commit", "-q", "-m", "pretty");
    expect(run(FORMAT, [], { BASE_REF: b }).status).toBe(0);
  });

  it("does not check files that were deleted, and falls back to HEAD~1 for a missing base", () => {
    const missing = "f".repeat(40);
    writeFileSync(join(dir, "a.ts"), "export const a = 1;\n");
    git("add", "-A");
    git("commit", "-q", "-m", "a");
    const r = run(FORMAT, [], { BASE_REF: missing });
    expect(r.status).toBe(0);
    expect(r.stderr).toContain("comparing with HEAD~1");
    unlinkSync(join(dir, "a.ts"));
    git("add", "-A");
    git("commit", "-q", "-m", "remove a");
    expect(run(FORMAT, [], { BASE_REF: "HEAD~1" }).status).toBe(0);
  });

  it("treats an all-zero base (new branch push) as HEAD~1", () => {
    writeFileSync(join(dir, "b.ts"), "export const   b = 1\n");
    git("add", "-A");
    git("commit", "-q", "-m", "b");
    expect(run(FORMAT, [], { BASE_REF: "0".repeat(40) }).status).toBe(1);
  });
});
