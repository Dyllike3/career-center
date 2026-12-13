// Fake secrets are assembled at runtime so this file itself never contains a
// secret-looking literal (the scanner and gitleaks scan the repository too).
import { describe, expect, it } from "vitest";
import { ALLOW_MARKER, isForbiddenFile, scanFile, scanText } from "./secret-patterns.mjs";

const rand = (n) => "a1B2c3D4e5F6g7H8i9J0kLmNoPqRsTuVwXyZ".repeat(3).slice(0, n);
const fakes = {
  "AWS access key id": () => "AK" + "IA" + "ABCDEFGHIJKLMNOP",
  "Anthropic API key": () => "sk-" + "ant-" + rand(40),
  "GitHub token": () => "gh" + "p_" + rand(36),
  "Slack token": () => "xo" + "xb-" + "1234567890-abcdefghij",
  "Stripe live key": () => "sk" + "_live_" + rand(24),
  "Google API key": () => "AI" + "za" + rand(35),
  "Private key block": () => "-----BEGIN " + "RSA PRIVATE KEY-----",
  "JWT (possible Supabase service-role or session token)": () =>
    ["eyJ" + rand(20), "eyJ" + rand(20), rand(30)].join("."),
  "Secret-looking assignment": () => "ANTHROPIC_API_" + "KEY=" + rand(30),
};

describe("scanText", () => {
  for (const [rule, make] of Object.entries(fakes)) {
    it(`detects: ${rule}`, () => {
      const findings = scanText(`const x = "${make()}";\n`, "src/a.ts");
      expect(findings.map((f) => f.rule)).toContain(rule);
    });
  }

  it("reports file, line number and rule, but never the secret itself", () => {
    const secret = fakes["Anthropic API key"]();
    const findings = scanText(`line one\nkey: ${secret}\n`, "src/a.ts");
    expect(findings.map((f) => [f.path, f.line, f.rule])).toContainEqual([
      "src/a.ts",
      2,
      "Anthropic API key",
    ]);
    expect(JSON.stringify(findings)).not.toContain(secret);
  });

  it("ignores ordinary code and prose", () => {
    const text = [
      "const apiKeyName = process.env.ANTHROPIC_API_KEY;",
      "ANTHROPIC_API_KEY=",
      "Never paste an API key into chat.",
      "const skill = 'ask-anything';",
    ].join("\n");
    expect(scanText(text)).toEqual([]);
  });

  it("honours the allow marker on the same line only", () => {
    const secret = fakes["GitHub token"]();
    expect(scanText(`${secret} // ${ALLOW_MARKER}`)).toEqual([]);
    expect(scanText(`// ${ALLOW_MARKER}\n${secret}`)).toHaveLength(1);
  });
});

describe("scanFile / isForbiddenFile", () => {
  it("forbids .env files but allows the names-only example", () => {
    expect(isForbiddenFile(".env")).toBe(true);
    expect(isForbiddenFile(".env.local")).toBe(true);
    expect(isForbiddenFile("config/.env.production")).toBe(true);
    expect(isForbiddenFile(".env.example")).toBe(false);
    expect(isForbiddenFile("src/environment.ts")).toBe(false);
  });

  it("flags a staged .env.local even when its content looks harmless", () => {
    expect(scanFile(".env.local", "FOO=bar\n")).toHaveLength(1);
  });

  it("skips the lockfile", () => {
    expect(scanFile("package-lock.json", fakes["GitHub token"]())).toEqual([]);
  });
});

describe("additional rules (independent review findings 4 and 11)", () => {
  const rules = (text) => scanText(text).map((f) => f.rule);
  const long = "hunter2hunter2hunter2hunter2";

  it("catches lowercase and JSON credential literals", () => {
    expect(rules(`password = "${long}"`)).toContain("Credential-like literal");
    expect(rules(`{ "apiKey": "${long}" }`)).toContain("Credential-like literal");
    expect(rules(`const client_secret = '${long}';`)).toContain("Credential-like literal");
  });

  it("catches credentials embedded in a URL", () => {
    const url = "postgres://" + "user:" + "abcdefghijk@" + "db.example.com/app";
    expect(rules(`DATABASE_URL=${url}`)).toContain("URL with embedded credentials");
  });

  it("does not flag environment lookups, placeholders, or credential-free URLs", () => {
    expect(scanText("const SECRET = process.env.SOME_LONG_VARIABLE_NAME;")).toEqual([]);
    expect(scanText("const password = process.env.DB_PASSWORD_FOR_THE_APP_SERVER;")).toEqual([]);
    expect(scanText('token: "${{ secrets.GITHUB_TOKEN_FOR_THE_WORKFLOW }}"')).toEqual([]);
    expect(scanText("password: 'short'")).toEqual([]);
    expect(scanText("see https://example.com:3000/path and http://localhost:3000/api")).toEqual([]);
  });
});
