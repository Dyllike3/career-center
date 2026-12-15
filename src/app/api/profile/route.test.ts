// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, cookiesMock } from "@/test/cookies";

vi.mock("next/headers", () => cookiesMock);

import { DEV_SESSION_COOKIE } from "@/server/auth";
import { resetMemoryBackend } from "@/server/db/memory";
import { GET, PUT } from "./route";

const S1 = "11111111-1111-4111-8111-111111111111";
const profile = { skills: [{ id: S1, name: "TypeScript", status: "self-reported", evidence: [] }] };

function signInAs(email: string | null) {
  cookieJar.clear();
  if (email) cookieJar.set(DEV_SESSION_COOKIE, email);
}

function put(body: unknown, raw?: string) {
  return PUT(
    new Request("http://localhost/api/profile", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: raw ?? JSON.stringify(body),
    }),
  );
}

const get = () => GET(new Request("http://localhost/api/profile"));

describe("/api/profile", () => {
  beforeEach(() => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
    resetMemoryBackend();
    signInAs(null);
  });

  it("returns 401 with the error envelope when not signed in", async () => {
    for (const res of [await get(), await put({ profile })]) {
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({
        error: { code: "unauthorized", message: expect.any(String) },
      });
    }
  });

  it("treats a malformed session cookie as signed out", async () => {
    cookieJar.set(DEV_SESSION_COOKIE, "not-an-email");
    expect((await get()).status).toBe(401);
  });

  it("returns an empty profile for a new signed-in user", async () => {
    signInAs("alice@example.com");
    const res = await get();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { skills: [] } });
  });

  it("saves and returns the signed-in user's profile", async () => {
    signInAs("alice@example.com");
    const res = await put({ profile });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: profile });
    expect(await (await get()).json()).toEqual({ data: profile });
  });

  it("isolates users: Bob cannot see or overwrite Alice's profile", async () => {
    signInAs("alice@example.com");
    await put({ profile });

    signInAs("bob@example.com");
    expect(await (await get()).json()).toEqual({ data: { skills: [] } });
    await put({ profile: { skills: [] } });

    signInAs("alice@example.com");
    expect(await (await get()).json()).toEqual({ data: profile });
  });

  it("ignores a userId in the body and writes only to the session user", async () => {
    signInAs("bob@example.com");
    await put({ userId: "dev:alice@example.com", profile });

    signInAs("alice@example.com");
    expect(await (await get()).json()).toEqual({ data: { skills: [] } });
    signInAs("bob@example.com");
    expect(await (await get()).json()).toEqual({ data: profile });
  });

  it("rejects invalid profiles with 400 and field messages", async () => {
    signInAs("alice@example.com");
    const res = await put({
      profile: { skills: [{ ...profile.skills[0], status: "demonstrated" }] },
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("validation_failed");
    expect(body.error.fields["skills.0.status"]).toMatch(/evidence/);
  });

  it("rejects malformed JSON and a missing profile property with 400", async () => {
    signInAs("alice@example.com");
    expect((await put(null, "{not json")).status).toBe(400);
    expect((await put({ skills: [] })).status).toBe(400);
  });

  it("rejects an oversized body with 413", async () => {
    signInAs("alice@example.com");
    const res = await put(null, JSON.stringify({ profile, pad: "x".repeat(600_000) }));
    expect(res.status).toBe(413);
    expect((await res.json()).error.code).toBe("payload_too_large");
  });
});
