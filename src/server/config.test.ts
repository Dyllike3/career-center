import { describe, expect, it } from "vitest";
import { resolveBackend } from "./config";

describe("resolveBackend", () => {
  it("uses supabase when its URL is configured", () => {
    expect(resolveBackend({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co" })).toBe("supabase");
  });

  it("falls back to memory in development when nothing is configured", () => {
    expect(resolveBackend({ NODE_ENV: "development" })).toBe("memory");
  });

  it("honors an explicit CAREER_CENTER_BACKEND", () => {
    expect(
      resolveBackend({
        CAREER_CENTER_BACKEND: "memory",
        NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
      }),
    ).toBe("memory");
  });

  it("refuses the memory backend in production (fails closed)", () => {
    expect(() => resolveBackend({ NODE_ENV: "production" })).toThrow(/production/);
    expect(() =>
      resolveBackend({ NODE_ENV: "production", CAREER_CENTER_BACKEND: "memory" }),
    ).toThrow(/production/);
  });

  it("allows test backends in a production build only with the explicit opt-in", () => {
    expect(resolveBackend({ NODE_ENV: "production", CAREER_CENTER_ALLOW_TEST_BACKENDS: "1" })).toBe(
      "memory",
    );
  });

  it("refuses test backends on Vercel even with the opt-in flag", () => {
    expect(() =>
      resolveBackend({
        VERCEL: "1",
        NODE_ENV: "production",
        CAREER_CENTER_ALLOW_TEST_BACKENDS: "1",
      }),
    ).toThrow(/Vercel/);
    expect(() =>
      resolveBackend({ VERCEL_ENV: "preview", CAREER_CENTER_BACKEND: "memory" }),
    ).toThrow(/Vercel/);
  });

  it("rejects an unknown backend name", () => {
    expect(() => resolveBackend({ CAREER_CENTER_BACKEND: "mysql" })).toThrow(
      /CAREER_CENTER_BACKEND/,
    );
  });
});
