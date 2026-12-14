// @vitest-environment node
/**
 * Review E1: the session cookies Supabase sets while verifying the link must
 * be written to the request's cookie store (next/headers cookies()), which
 * Next attaches to the redirect response. Here the real
 * createSupabaseServerClient is used; only @supabase/ssr is mocked, and the
 * mocked verifyOtp calls setAll the way the Supabase client does on success.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, cookiesMock } from "@/test/cookies";

vi.mock("next/headers", () => cookiesMock);

type CookieMethods = { setAll(c: { name: string; value: string; options?: object }[]): void };
let lastCookies: CookieMethods | null = null;

vi.mock("@supabase/ssr", () => ({
  createServerClient: (_url: string, _key: string, opts: { cookies: CookieMethods }) => {
    lastCookies = opts.cookies;
    return {
      auth: {
        verifyOtp: async () => {
          opts.cookies.setAll([
            { name: "sb-example-auth-token", value: "session-value", options: { path: "/" } },
          ]);
          return { data: { user: { id: "u1" }, session: {} }, error: null };
        },
      },
    };
  },
}));

import { GET } from "./route";

describe("GET /auth/confirm session cookies", () => {
  beforeEach(() => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "supabase");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-publishable-key");
    cookieJar.clear();
    lastCookies = null;
  });

  it("writes the session cookies set during verifyOtp into the request cookie store", async () => {
    const res = await GET(
      new Request(
        "http://localhost:3000/auth/confirm?token_hash=0123456789abcdef&type=email&next=%2Fprofile",
      ),
    );
    expect(lastCookies).not.toBeNull();
    expect(res.headers.get("location")).toBe("http://localhost:3000/profile");
    expect(cookieJar.get("sb-example-auth-token")).toBe("session-value");
  });
});
