import { describe, expect, it } from "vitest";
import { parseDeployUrl, runSmoke } from "./deploy-smoke.mjs";

const reply = (status, body) => ({ status, json: async () => body });
const fakeFetch = (map) => async (url) => map[new URL(url).pathname];

describe("parseDeployUrl", () => {
  it("accepts https URLs and returns the origin", () => {
    expect(parseDeployUrl("https://app-git-x.vercel.app/some/path")).toEqual({
      ok: true,
      origin: "https://app-git-x.vercel.app",
    });
  });
  it("rejects missing, non-https, and credential-bearing URLs", () => {
    expect(parseDeployUrl(undefined).ok).toBe(false);
    expect(parseDeployUrl("http://example.com").ok).toBe(false);
    expect(parseDeployUrl("https://user:pw@example.com").ok).toBe(false);
  });
});

describe("runSmoke", () => {
  const good = {
    "/": reply(200),
    "/api/me": reply(401, { error: { code: "unauthorized", message: "x" } }),
  };
  it("passes for a healthy deployment", async () => {
    expect(await runSmoke("https://x.test", fakeFetch(good))).toEqual([]);
  });
  it("fails when the home page is not 200", async () => {
    const failures = await runSmoke("https://x.test", fakeFetch({ ...good, "/": reply(500) }));
    expect(failures).toEqual(["GET / returned 500, expected 200"]);
  });
  it("fails when /api/me is open or has the wrong envelope", async () => {
    const open = await runSmoke(
      "https://x.test",
      fakeFetch({ ...good, "/api/me": reply(200, {}) }),
    );
    expect(open[0]).toMatch(/expected 401/);
    const wrong = await runSmoke(
      "https://x.test",
      fakeFetch({ ...good, "/api/me": reply(401, { error: { code: "other" } }) }),
    );
    expect(wrong[0]).toMatch(/unauthorized envelope/);
  });

  it("gives every request an abort signal so a hanging host cannot hold the job", async () => {
    const signals = [];
    const spy = async (url, options) => {
      signals.push(options.signal);
      return url.endsWith("/api/me") ? new Response(null, { status: 401 }) : new Response("ok");
    };
    await runSmoke("https://x.test", spy);
    expect(signals).toHaveLength(2);
    for (const signal of signals) expect(signal).toBeInstanceOf(AbortSignal);
  });
});
