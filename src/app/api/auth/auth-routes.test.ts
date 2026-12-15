// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, cookiesMock } from "@/test/cookies";

vi.mock("next/headers", () => cookiesMock);

import { DEV_SESSION_COOKIE } from "@/server/auth";
import { GET as me } from "../me/route";
import { POST as login } from "./login/route";
import { POST as logout } from "./logout/route";

function loginWith(body: unknown) {
  return login(
    new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

describe("auth routes (memory backend)", () => {
  beforeEach(() => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
    cookieJar.clear();
  });

  it("signs in with a valid email and password and sets the dev session cookie", async () => {
    const res = await loginWith({
      email: " Alice@Example.com ",
      password: "correct-horse",
      mode: "signin",
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      data: {
        user: { id: expect.any(String), email: "alice@example.com" },
        needsConfirmation: false,
      },
    });
    expect(cookieJar.get(DEV_SESSION_COOKIE)).toBe("alice@example.com");
  });

  it.each([
    [{ email: "nope", password: "correct-horse", mode: "signin" }, "email"],
    [{ email: "a@example.com", password: "short", mode: "signin" }, "password"],
    [{ email: "a@example.com", password: "correct-horse", mode: "hack" }, "mode"],
  ])("rejects invalid credentials input %#", async (body, field) => {
    const res = await loginWith(body);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe("validation_failed");
    expect(json.error.fields[field]).toBeDefined();
    expect(cookieJar.has(DEV_SESSION_COOKIE)).toBe(false);
  });

  it("/api/me returns the signed-in user, or 401", async () => {
    expect((await me(new Request("http://localhost/api/me"))).status).toBe(401);
    await loginWith({ email: "alice@example.com", password: "correct-horse", mode: "signup" });
    const res = await me(new Request("http://localhost/api/me"));
    expect(res.status).toBe(200);
    expect((await res.json()).data.email).toBe("alice@example.com");
  });

  it("rejects login and logout sent as a cross-site form (not JSON) with 415", async () => {
    const form = (url: string, body: string) =>
      new Request(url, { method: "POST", headers: { "content-type": "text/plain" }, body });
    const res = await login(
      form(
        "http://localhost/api/auth/login",
        '{"email":"evil@example.com","password":"correct-horse","mode":"signin","x":"="}',
      ),
    );
    expect(res.status).toBe(415);
    expect(cookieJar.has(DEV_SESSION_COOKIE)).toBe(false);

    await loginWith({ email: "alice@example.com", password: "correct-horse", mode: "signin" });
    expect((await logout(form("http://localhost/api/auth/logout", ""))).status).toBe(415);
    expect(cookieJar.has(DEV_SESSION_COOKIE)).toBe(true);
  });

  it("logout clears the session", async () => {
    await loginWith({ email: "alice@example.com", password: "correct-horse", mode: "signin" });
    const res = await logout(
      new Request("http://localhost/api/auth/logout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      }),
    );
    expect(res.status).toBe(200);
    expect(cookieJar.has(DEV_SESSION_COOKIE)).toBe(false);
    expect((await me(new Request("http://localhost/api/me"))).status).toBe(401);
  });
});
