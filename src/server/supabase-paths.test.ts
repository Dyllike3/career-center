// @vitest-environment node
/**
 * Supabase code paths with a mocked Supabase client. These prove our code
 * calls the client correctly and fails closed; they do NOT prove Supabase or
 * RLS behavior (that needs a real project: supabase/tests/rls_isolation.sql).
 */
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookiesMock } from "@/test/cookies";

vi.mock("next/headers", () => cookiesMock);

const getClaims = vi.fn();
const rpc = vi.fn();
const from = vi.fn();

vi.mock("./supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getClaims }, rpc, from }),
}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { getClaims } }),
}));

import { GET } from "@/app/api/profile/route";
import { proxy } from "@/proxy";
import { getCurrentUser } from "./auth";
import { SupabaseProfileRepository } from "./db/supabase";

const USER = "aaaaaaaa-0000-4000-8000-000000000001";

beforeEach(() => {
  vi.stubEnv("CAREER_CENTER_BACKEND", "supabase");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-publishable-key");
  getClaims.mockReset();
  rpc.mockReset();
  from.mockReset();
});

describe("getCurrentUser (supabase backend)", () => {
  it("returns the user from verified JWT claims", async () => {
    getClaims.mockResolvedValue({
      data: { claims: { sub: USER, email: "alice@example.com" } },
      error: null,
    });
    expect(await getCurrentUser()).toEqual({ id: USER, email: "alice@example.com" });
  });

  it.each([
    ["an error (forged/expired token)", { data: null, error: new Error("invalid JWT") }],
    ["no claims", { data: { claims: null }, error: null }],
    ["claims without sub", { data: { claims: { email: "x@example.com" } }, error: null }],
  ])("returns null for %s", async (_label, result) => {
    getClaims.mockResolvedValue(result);
    expect(await getCurrentUser()).toBeNull();
  });

  it("an unverifiable session makes the API answer 401", async () => {
    getClaims.mockResolvedValue({ data: null, error: new Error("invalid JWT") });
    const res = await GET(new Request("http://localhost/api/profile"));
    expect(res.status).toBe(401);
  });
});

describe("SupabaseProfileRepository", () => {
  it("replace() calls the replace_profile RPC with the profile only (no user id)", async () => {
    rpc.mockResolvedValue({ error: null });
    const repo = new SupabaseProfileRepository({ rpc, from } as never, USER);
    const profile = { skills: [] };
    await repo.replace(USER, profile);
    expect(rpc).toHaveBeenCalledWith("replace_profile", { p_profile: profile });
  });

  it("refuses to act for a different user than the session user", async () => {
    const repo = new SupabaseProfileRepository({ rpc, from } as never, USER);
    await expect(repo.replace("someone-else", { skills: [] })).rejects.toThrow(/different user/);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("load() maps rows and orders evidence by position; errors carry only the code", async () => {
    const order = vi.fn().mockResolvedValue({
      data: [
        {
          id: "s1",
          name: "Go",
          status: "demonstrated",
          position: 0,
          evidence: [
            { id: "e2", text: "second", url: null, position: 1 },
            { id: "e1", text: "first", url: "https://example.com", position: 0 },
          ],
        },
      ],
      error: null,
    });
    from.mockReturnValue({ select: () => ({ eq: () => ({ order }) }) });
    const repo = new SupabaseProfileRepository({ rpc, from } as never, USER);
    expect(await repo.load(USER)).toEqual({
      skills: [
        {
          id: "s1",
          name: "Go",
          status: "demonstrated",
          evidence: [
            { id: "e1", text: "first", url: "https://example.com" },
            { id: "e2", text: "second" },
          ],
        },
      ],
    });

    order.mockResolvedValue({
      data: null,
      error: { code: "42501", message: "skill Secret Project denied" },
    });
    const err = await repo.load(USER).catch((e: Error) => e);
    expect(String(err)).toMatch(/42501/);
    expect(String(err)).not.toMatch(/Secret Project/);
  });
});

describe("proxy (supabase backend)", () => {
  it("redirects to /login when the session has no verified claims", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    const res = await proxy(new NextRequest("http://localhost/profile"));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location")!).pathname).toBe("/login");
  });

  it("lets a verified session through", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: USER } }, error: null });
    const res = await proxy(new NextRequest("http://localhost/profile"));
    expect(res.headers.get("location")).toBeNull();
  });
});
