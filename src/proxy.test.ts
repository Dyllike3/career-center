// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { proxy } from "./proxy";

function request(path: string, cookie?: string) {
  return new NextRequest(`http://localhost${path}`, {
    headers: cookie ? { cookie } : {},
  });
}

describe("proxy route guard (memory backend)", () => {
  beforeEach(() => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
  });

  it.each([
    "/profile",
    "/experience",
    "/gap-analysis",
    "/resume-import",
    "/interview",
    "/jobs",
    "/portfolio",
    "/planner",
    "/applications",
  ])("redirects signed-out visitors from %s to /login with a return path", async (path) => {
    const res = await proxy(request(path));
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get("location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe(path);
  });

  it("lets signed-in visitors through", async () => {
    const res = await proxy(request("/profile", "cc_dev_session=alice@example.com"));
    expect(res.headers.get("location")).toBeNull();
  });

  it.each(["/", "/login", "/signup", "/auth/confirm"])(
    "does not guard public page %s",
    async (path) => {
      const res = await proxy(request(path));
      expect(res.headers.get("location")).toBeNull();
    },
  );

  it("does not redirect API routes (they answer 401 JSON themselves)", async () => {
    const res = await proxy(request("/api/profile"));
    expect(res.headers.get("location")).toBeNull();
  });
});
