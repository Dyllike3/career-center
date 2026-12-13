#!/usr/bin/env node
// Smoke test for a deployed URL (used by .github/workflows/deploy-check.yml).
//   DEPLOY_URL=https://example.vercel.app node scripts/deploy-smoke.mjs
// Checks: the home page answers 200, and a signed-out request to /api/me is
// rejected with the JSON error envelope { error: { code: "unauthorized" } }.
import { pathToFileURL } from "node:url";

export function parseDeployUrl(raw) {
  let url;
  try {
    url = new URL(String(raw ?? ""));
  } catch {
    return { ok: false, reason: "DEPLOY_URL is missing or not a URL" };
  }
  if (url.protocol !== "https:") return { ok: false, reason: "DEPLOY_URL must use https" };
  if (url.username || url.password)
    return { ok: false, reason: "DEPLOY_URL must not embed credentials" };
  return { ok: true, origin: url.origin };
}

export async function runSmoke(origin, fetchImpl = fetch) {
  const failures = [];
  const home = await fetchImpl(`${origin}/`, {
    redirect: "manual",
    signal: AbortSignal.timeout(15_000),
  });
  if (home.status !== 200) failures.push(`GET / returned ${home.status}, expected 200`);

  const me = await fetchImpl(`${origin}/api/me`, {
    redirect: "manual",
    signal: AbortSignal.timeout(15_000),
  });
  if (me.status !== 401) {
    failures.push(`GET /api/me returned ${me.status}, expected 401`);
  } else {
    const body = await me.json().catch(() => null);
    if (body?.error?.code !== "unauthorized")
      failures.push("GET /api/me did not return the unauthorized envelope");
  }
  return failures;
}

async function main() {
  const parsed = parseDeployUrl(process.env.DEPLOY_URL);
  if (!parsed.ok) {
    console.error(`deploy-smoke: ${parsed.reason}`);
    process.exit(1);
  }
  console.log(`deploy-smoke: ${process.env.DEPLOY_ENVIRONMENT || "deployment"} ${parsed.origin}`);
  const failures = await runSmoke(parsed.origin);
  for (const f of failures) console.error(`deploy-smoke: ${f}`);
  if (failures.length > 0) process.exit(1);
  console.log("deploy-smoke: ok");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
