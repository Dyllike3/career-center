// Pure secret-detection helpers shared by scripts/scan-secrets.mjs and its tests.
// Patterns are deliberately conservative: a false positive blocks a commit, a
// false negative is caught by the second layer (gitleaks in CI).

export const SECRET_PATTERNS = [
  { name: "AWS access key id", re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { name: "Anthropic API key", re: /\bsk-ant-[A-Za-z0-9_-]{20,}/ },
  { name: "OpenAI-style API key", re: /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}/ },
  { name: "GitHub token", re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { name: "GitHub fine-grained token", re: /\bgithub_pat_[A-Za-z0-9_]{50,}/ },
  { name: "Slack token", re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/ },
  { name: "Stripe live key", re: /\b[sr]k_live_[A-Za-z0-9]{16,}/ },
  { name: "Google API key", re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  {
    name: "Private key block",
    re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY(?: BLOCK)?-----/,
  },
  {
    name: "JWT (possible Supabase service-role or session token)",
    re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
  },
  {
    name: "Secret-looking assignment",
    re: /\b(?:ANTHROPIC_API_KEY|SUPABASE_SERVICE_ROLE_KEY|SERVICE_ROLE_KEY|[A-Z_]*(?:SECRET|PASSWORD|TOKEN))\s*[:=]\s*["']?(?!process\.env|\$\{)[A-Za-z0-9/_+=.-]{20,}/,
  },
  {
    // Case-insensitive, also matches JSON ("apiKey": "...") and lowercase variables.
    // Requires a quoted literal of 16+ characters, so `password = process.env.X` is fine.
    name: "Credential-like literal",
    re: /\b[\w.-]*(?:password|passwd|secret|api[_-]?key|token)[\w.-]*["']?\s*[:=]\s*["'](?!process\.env|\$\{)[A-Za-z0-9/_+=.-]{16,}["']/i,
  },
  { name: "URL with embedded credentials", re: /\b[a-z][a-z0-9+.-]*:\/\/[^\s:@/]+:[^\s@/]{6,}@/i },
];

export const ALLOW_MARKER = "secret-scan:allow";

/** Paths that are never scanned for content (lockfile hashes look like secrets). */
export function isSkippedPath(path) {
  return path === "package-lock.json" || path.startsWith("node_modules/");
}

/** `.env*` files must never be committed, except the names-only example. */
export function isForbiddenFile(path) {
  const base = path.split("/").pop() ?? "";
  return /^\.env(\..*)?$/.test(base) && base !== ".env.example";
}

/**
 * Scan text and return findings. A finding never contains the matched secret:
 * only its line number and the rule name, so logs cannot leak it.
 */
export function scanText(text, path = "<input>") {
  const findings = [];
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    if (line.includes(ALLOW_MARKER)) return;
    for (const { name, re } of SECRET_PATTERNS) {
      if (re.test(line)) findings.push({ path, line: i + 1, rule: name });
    }
  });
  return findings;
}

export function scanFile(path, text) {
  if (isForbiddenFile(path)) {
    return [{ path, line: 0, rule: "Environment file must not be committed" }];
  }
  if (isSkippedPath(path)) return [];
  return scanText(text, path);
}
