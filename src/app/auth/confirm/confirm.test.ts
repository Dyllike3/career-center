// @vitest-environment node
/**
 * Email-confirmation callback (/auth/confirm) with a mocked Supabase client.
 * This proves our handler calls verifyOtp correctly and fails closed; it does
 * not prove Supabase's behaviour (that needs a real project, issue #5).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookiesMock } from "@/test/cookies";

vi.mock("next/headers", () => cookiesMock);

const verifyOtp = vi.fn();
vi.mock("@/server/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { verifyOtp } }),
}));

import { GET } from "./route";

const HASH = "0123456789abcdef0123456789abcdef0123456789abcdef01234567";
const get = (query: string) => GET(new Request(`http://localhost:3000/auth/confirm${query}`));

function location(res: Response): string {
  return res.headers.get("location") ?? "";
}

describe("GET /auth/confirm", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv("CAREER_CENTER_BACKEND", "supabase");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-publishable-key");
    verifyOtp.mockReset();
  });

  it("verifies the token hash and redirects to the safe next path on the same site", async () => {
    verifyOtp.mockResolvedValue({ data: { user: { id: "u1" }, session: {} }, error: null });
    const res = await get(`?token_hash=${HASH}&type=email&next=%2Finterview`);
    expect(verifyOtp).toHaveBeenCalledWith({ type: "email", token_hash: HASH });
    expect(res.status).toBe(303);
    expect(location(res)).toBe("http://localhost:3000/interview");
    expect(res.headers.get("cache-control")).toMatch(/no-store/);
  });

  it("an off-site next is replaced by /profile", async () => {
    verifyOtp.mockResolvedValue({ data: { user: { id: "u1" }, session: {} }, error: null });
    const res = await get(`?token_hash=${HASH}&type=email&next=%2F%2Fevil.example`);
    expect(location(res)).toBe("http://localhost:3000/profile");
  });

  it("an invalid or expired link sends the user to sign in with a generic notice", async () => {
    verifyOtp.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: "Token has expired or is invalid", code: "otp_expired" },
    });
    const res = await get(`?token_hash=${HASH}&type=email`);
    expect(res.status).toBe(303);
    expect(location(res)).toBe("http://localhost:3000/login?error=confirm");
    expect(res.headers.get("cache-control")).toMatch(/no-store/);
  });

  it("malformed parameters never reach Supabase", async () => {
    for (const q of [
      "",
      "?type=email",
      `?token_hash=${HASH}&type=recovery`,
      "?token_hash=a%20b&type=email",
    ]) {
      const res = await get(q);
      expect(location(res)).toBe("http://localhost:3000/login?error=confirm");
    }
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("a Supabase failure (thrown error) fails closed to the sign-in notice", async () => {
    verifyOtp.mockRejectedValue(new Error("network down"));
    const res = await get(`?token_hash=${HASH}&type=email`);
    expect(location(res)).toBe("http://localhost:3000/login?error=confirm");
  });

  it("memory backend: there is nothing to confirm, go to sign in", async () => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
    const res = await get(`?token_hash=${HASH}&type=email`);
    expect(location(res)).toBe("http://localhost:3000/login");
    expect(res.headers.get("cache-control")).toMatch(/no-store/);
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("malformed links are not cached either (review E2)", async () => {
    const res = await get("?type=email");
    expect(res.headers.get("cache-control")).toMatch(/no-store/);
  });

  it("confirms a type=signup link through the route (review AC1 note)", async () => {
    verifyOtp.mockResolvedValue({ data: { user: { id: "u1" }, session: {} }, error: null });
    await get(`?token_hash=${HASH}&type=signup`);
    expect(verifyOtp).toHaveBeenCalledWith({ type: "signup", token_hash: HASH });
  });

  it("a misconfigured backend still ends on the sign-in notice, not a 500 page (review C1)", async () => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "bogus");
    const res = await get(`?token_hash=${HASH}&type=email`);
    expect(res.status).toBe(303);
    expect(location(res)).toBe("http://localhost:3000/login?error=confirm");
    expect(verifyOtp).not.toHaveBeenCalled();
  });
});
