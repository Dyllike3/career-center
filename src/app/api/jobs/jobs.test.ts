// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, cookiesMock } from "@/test/cookies";

vi.mock("next/headers", () => cookiesMock);

import { DEV_SESSION_COOKIE } from "@/server/auth";
import { getMemoryJobRepository, resetMemoryJobs } from "@/server/db/jobs/memory";
import { resetMemoryBackend } from "@/server/db/memory";
import { GET, POST } from "./route";
import { DELETE, GET as GET_ONE, PATCH } from "./[id]/route";

const signInAs = (email: string | null) => {
  cookieJar.clear();
  if (email) cookieJar.set(DEV_SESSION_COOKIE, email);
};
const json = (method: string, body: unknown, extra: Record<string, string> = {}) =>
  new Request("http://localhost/api/jobs", {
    method,
    headers: { "content-type": "application/json", ...extra },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const list = () => GET(new Request("http://localhost/api/jobs"));

async function create(body: unknown) {
  const res = await POST(json("POST", body));
  return { res, body: await res.json() };
}

describe("/api/jobs", () => {
  beforeEach(() => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
    resetMemoryBackend();
    resetMemoryJobs();
    signInAs(null);
  });

  it("returns 401 with the error envelope on every route when signed out", async () => {
    const id = "11111111-1111-4111-8111-111111111111";
    const responses = [
      await list(),
      await POST(json("POST", { title: "T" })),
      await GET_ONE(new Request("http://localhost/api/jobs/x"), ctx(id)),
      await PATCH(json("PATCH", { title: "T" }), ctx(id)),
      await DELETE(new Request("http://localhost/api/jobs/x", { method: "DELETE" }), ctx(id)),
    ];
    for (const res of responses) {
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({
        error: { code: "unauthorized", message: expect.any(String) },
      });
    }
  });

  it("creates a job: 201, server-made id, empty requirements, and ignores userId in the body", async () => {
    signInAs("alice@example.com");
    const before = Date.now();
    const { res, body } = await create({
      title: "Frontend Engineer",
      company: "Example Corp",
      userId: "someone-else",
      id: "not-used",
      requirements: [{ name: "Go" }],
      createdAt: "2000-01-01T00:00:00.000Z",
    });
    expect(res.status).toBe(201);
    expect(body.data).toMatchObject({
      title: "Frontend Engineer",
      company: "Example Corp",
      requirements: [],
    });
    expect(body.data.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    // createdAt is made by the server, not taken from the body.
    const createdAt = new Date(body.data.createdAt).getTime();
    expect(createdAt).toBeGreaterThanOrEqual(before);
    expect(createdAt).toBeLessThanOrEqual(Date.now());

    const stored = await (await list()).json();
    expect(stored.data).toHaveLength(1);
  });

  it("returns 400 with per-field messages for invalid input", async () => {
    signInAs("alice@example.com");
    const { res, body } = await create({
      title: "",
      url: "javascript:alert(1)",
    });
    expect(res.status).toBe(400);
    expect(body.error.code).toBe("validation_failed");
    expect(Object.keys(body.error.fields).sort()).toEqual(["title", "url"]);
    expect((await (await list()).json()).data).toEqual([]);
  });

  it("returns 400 for invalid JSON, 415 for a non-JSON content type, 413 for a huge body", async () => {
    signInAs("alice@example.com");
    expect((await POST(json("POST", "{not json"))).status).toBe(400);
    const form = new Request("http://localhost/api/jobs", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: JSON.stringify({ title: "T" }),
    });
    expect((await POST(form)).status).toBe(415);
    const huge = await POST(json("POST", { title: "T", description: "x".repeat(130 * 1024) }));
    expect(huge.status).toBe(413);
    expect((await huge.json()).error.code).toBe("payload_too_large");
  });

  it("applies the same transport rules to PATCH: 415, 413 (also via content-length), and 400", async () => {
    signInAs("alice@example.com");
    const { body } = await create({ title: "T" });
    const id = body.data.id as string;
    const text = new Request("http://localhost/api/jobs/" + id, {
      method: "PATCH",
      headers: { "content-type": "text/plain" },
      body: JSON.stringify({ title: "X" }),
    });
    expect((await PATCH(text, ctx(id))).status).toBe(415);
    expect((await PATCH(json("PATCH", "{nope"), ctx(id))).status).toBe(400);
    const declared = json("PATCH", { title: "X" }, { "content-length": String(200 * 1024) });
    expect((await PATCH(declared, ctx(id))).status).toBe(413);
    const huge = json("PATCH", { description: "x".repeat(130 * 1024) });
    expect((await PATCH(huge, ctx(id))).status).toBe(413);
  });

  it("accepts a maximum-length description even when every character is JSON-escaped", async () => {
    signInAs("alice@example.com");
    const { res } = await create({
      title: "Big",
      description: "\u0001".repeat(20_000),
    });
    expect(res.status).toBe(201);
  });

  it("accepts an upper-case uuid in the path", async () => {
    signInAs("alice@example.com");
    const { body } = await create({ title: "Case" });
    const upper = (body.data.id as string).toUpperCase();
    const res = await GET_ONE(new Request("http://localhost/api/jobs/x"), ctx(upper));
    expect(res.status).toBe(200);
  });

  it("lists only the signed-in user's jobs, newest first", async () => {
    signInAs("alice@example.com");
    await create({ title: "A1" });
    await create({ title: "A2" });
    signInAs("bob@example.com");
    await create({ title: "B1" });

    const bob = await (await list()).json();
    expect(bob.data.map((j: { title: string }) => j.title)).toEqual(["B1"]);
    signInAs("alice@example.com");
    const alice = await (await list()).json();
    expect(alice.data.map((j: { title: string }) => j.title)).toEqual(["A2", "A1"]);
  });

  it("gets, patches, and deletes one's own job", async () => {
    signInAs("alice@example.com");
    const { body } = await create({ title: "T", company: "Example Corp" });
    const id = body.data.id as string;

    const got = await GET_ONE(new Request("http://localhost/api/jobs/" + id), ctx(id));
    expect(got.status).toBe(200);
    expect((await got.json()).data.title).toBe("T");

    const patched = await PATCH(json("PATCH", { title: "T2", company: null }), ctx(id));
    expect(patched.status).toBe(200);
    const patchedBody = await patched.json();
    expect(patchedBody.data.title).toBe("T2");
    expect("company" in patchedBody.data).toBe(false);

    const bad = await PATCH(json("PATCH", { title: "" }), ctx(id));
    expect(bad.status).toBe(400);

    const del = await DELETE(
      new Request("http://localhost/api/jobs/" + id, { method: "DELETE" }),
      ctx(id),
    );
    expect(del.status).toBe(200);
    expect((await (await list()).json()).data).toEqual([]);
  });

  it("answers 404 (never 403) for another user's job on get, patch, and delete", async () => {
    signInAs("alice@example.com");
    const { body } = await create({ title: "Alice only" });
    const id = body.data.id as string;

    signInAs("bob@example.com");
    const responses = [
      await GET_ONE(new Request("http://localhost/api/jobs/" + id), ctx(id)),
      await PATCH(json("PATCH", { title: "Hacked" }), ctx(id)),
      await DELETE(new Request("http://localhost/api/jobs/" + id, { method: "DELETE" }), ctx(id)),
    ];
    for (const res of responses) {
      expect(res.status).toBe(404);
      expect((await res.json()).error.code).toBe("not_found");
    }
    signInAs("alice@example.com");
    expect((await (await list()).json()).data[0].title).toBe("Alice only");
  });

  it("answers 404 for unknown and malformed ids", async () => {
    signInAs("alice@example.com");
    for (const id of ["22222222-2222-4222-8222-222222222222", "not-a-uuid", "1' or '1'='1"]) {
      const res = await GET_ONE(new Request("http://localhost/api/jobs/x"), ctx(id));
      expect(res.status).toBe(404);
    }
  });

  it("answers 409 on the 101st job", async () => {
    signInAs("alice@example.com");
    for (let i = 0; i < 100; i++)
      expect((await create({ title: `Job ${i}` })).res.status).toBe(201);
    const { res, body } = await create({ title: "One too many" });
    expect(res.status).toBe(409);
    expect(body.error.code).toBe("conflict");
  });

  it("returns a generic 500 that leaks no internals when storage fails", async () => {
    signInAs("alice@example.com");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(getMemoryJobRepository(), "list").mockRejectedValueOnce(
      new Error("relation target_jobs: password=hunter2 SELECT * FROM secrets"),
    );
    const res = await list();
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(text).not.toMatch(/hunter2|SELECT|target_jobs/);
    expect(JSON.parse(text).error.code).toBe("internal");
  });
});
