// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, cookiesMock } from "@/test/cookies";
vi.mock("next/headers", () => cookiesMock);
import { GET, POST, PATCH } from "./route";
import { DEV_SESSION_COOKIE, getCurrentUser } from "@/server/auth";
import {
  memoryApplications,
  resetApplications,
} from "@/server/db/applications";
import {
  getMemoryJobRepository,
  resetMemoryJobs,
} from "@/server/db/jobs/memory";
const id = "aaaaaaaa-0000-4000-8000-000000000001";
const req = (body: unknown, type = "application/json") =>
  new Request("http://localhost/api/applications", {
    method: "POST",
    headers: { "content-type": type },
    body: JSON.stringify(body),
  });
const get = () => GET(new Request("http://localhost/api/applications"));
const signIn = (who = "alice.tracker@example.com") =>
  cookieJar.set(DEV_SESSION_COOKIE, who);
describe("application routes", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
    cookieJar.clear();
    resetApplications();
    resetMemoryJobs();
  });
  it("requires sessions on all routes", async () => {
    for (const fn of [GET, POST, PATCH])
      expect((await fn(req({}))).status).toBe(401);
  });
  it("creates, lists and partially edits without trusting identity", async () => {
    signIn();
    const user = (await getCurrentUser())!;
    await getMemoryJobRepository().create(user.id, {
      id,
      title: "Target",
      requirements: [],
      createdAt: "2026-12-13T00:00:00Z",
    });
    const res = await POST(
      req({
        company: "Example",
        role: "Developer",
        stage: "applied",
        appliedOn: "2026-12-13",
        notes: "Keep",
        targetJobId: id,
        id,
        userId: "forged",
        updatedAt: "fake",
      }),
    );
    expect(res.status).toBe(201);
    const record = (await res.json()).data;
    expect(record.id).not.toBe(id);
    expect(record.updatedAt).not.toBe("fake");
    expect((await (await get()).json()).data).toHaveLength(1);
    const edited = await PATCH(
      req({
        id: record.id,
        stage: "offer",
        notes: null,
        appliedOn: "",
        targetJobId: null,
        userId: "forged",
      }),
    );
    expect(edited.status).toBe(200);
    expect((await edited.json()).data).toMatchObject({
      company: "Example",
      role: "Developer",
      stage: "offer",
    });
    const saved = (await (await get()).json()).data[0];
    expect(saved.notes).toBeUndefined();
    expect(saved.appliedOn).toBeUndefined();
    expect(saved.targetJobId).toBeUndefined();
    signIn("bob.tracker@example.com");
    expect((await (await get()).json()).data).toEqual([]);
    expect(
      (await PATCH(req({ id: record.id, stage: "rejected" }))).status,
    ).toBe(404);
    expect(
      (await POST(req({ company: "C", role: "R", targetJobId: id }))).status,
    ).toBe(404);
  });
  it("rejects invalid fields/IDs, unknown patches and foreign job links without mutation", async () => {
    signIn();
    expect(
      (await POST(req({ company: "C", role: "R", stage: "bad" }))).status,
    ).toBe(400);
    expect((await PATCH(req({ id: "bad", stage: "offer" }))).status).toBe(404);
    expect((await PATCH(req({ id, stage: "offer" }))).status).toBe(404);
    const record = (await (await POST(req({ company: "C", role: "R" }))).json())
      .data;
    expect((await PATCH(req({ id: record.id }))).status).toBe(400);
    expect((await PATCH(req({ id: record.id, targetJobId: id }))).status).toBe(
      404,
    );
    expect(
      (await PATCH(req({ id: record.id, appliedOn: "2026-02-30" }))).status,
    ).toBe(400);
    expect((await (await get()).json()).data[0].stage).toBe("saved");
  });
  it("rejects malformed/oversized transport for both writes", async () => {
    signIn();
    for (const fn of [POST, PATCH]) {
      expect((await fn(req({}, "text/plain"))).status).toBe(415);
      expect(
        (
          await fn(
            new Request("http://localhost", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: "{",
            }),
          )
        ).status,
      ).toBe(400);
      expect((await fn(req("x".repeat(131073)))).status).toBe(413);
    }
  });
  it("uses generic envelopes for storage failures", async () => {
    signIn();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(memoryApplications(), "create").mockRejectedValue(
      Error("private database detail"),
    );
    const res = await POST(req({ company: "C", role: "R" }));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain(
      "private database detail",
    );
  });
});

it("concurrent disjoint partial patches preserve both changes", async () => {
  vi.restoreAllMocks();
  vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
  resetApplications();
  cookieJar.clear();
  signIn("concurrent@example.com");
  const record = (await (await POST(req({ company: "C", role: "R" }))).json())
    .data;
  const responses = await Promise.all([
    PATCH(req({ id: record.id, stage: "offer" })),
    PATCH(req({ id: record.id, notes: "Call Friday" })),
  ]);
  expect(responses.map((r) => r.status)).toEqual([200, 200]);
  expect((await (await get()).json()).data[0]).toMatchObject({
    stage: "offer",
    notes: "Call Friday",
  });
});
