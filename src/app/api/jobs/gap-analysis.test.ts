// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, cookiesMock } from "@/test/cookies";

vi.mock("next/headers", () => cookiesMock);

import { PUT as PUT_PROFILE } from "@/app/api/profile/route";
import { DEV_SESSION_COOKIE } from "@/server/auth";
import { getMemoryJobRepository, resetMemoryJobs } from "@/server/db/jobs/memory";
import { getMemoryProfileRepository, resetMemoryBackend } from "@/server/db/memory";
import { POST as CREATE_JOB } from "./route";
import { POST as ACCEPT } from "./[id]/requirements/route";
import { GET } from "./[id]/gap-analysis/route";

const signInAs = (email: string | null) => {
  cookieJar.clear();
  if (email) cookieJar.set(DEV_SESSION_COOKIE, email);
};
const json = (method: string, body: unknown) =>
  new Request("http://localhost/x", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const analyze = (id: string) => GET(new Request("http://localhost/x"), ctx(id));

const S1 = "aaaaaaaa-1111-4111-8111-aaaaaaaaaaa1";
const S2 = "aaaaaaaa-2222-4222-8222-aaaaaaaaaaa2";
const S3 = "aaaaaaaa-3333-4333-8333-aaaaaaaaaaa3";
const E1 = "eeeeeeee-1111-4111-8111-eeeeeeeeeee1";

async function putProfile(skills: unknown[]) {
  const res = await PUT_PROFILE(json("PUT", { profile: { skills } }));
  expect(res.status).toBe(200);
}

async function createJobWithRequirements(names: [string, "required" | "preferred"][]) {
  const created = await CREATE_JOB(json("POST", { title: "Frontend Engineer", description: "x" }));
  const id = (await created.json()).data.id as string;
  const res = await ACCEPT(
    json("POST", { requirements: names.map(([name, importance]) => ({ name, importance })) }),
    ctx(id),
  );
  expect(res.status).toBe(200);
  return id;
}

describe("GET /api/jobs/:id/gap-analysis", () => {
  beforeEach(() => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
    resetMemoryBackend();
    resetMemoryJobs();
    signInAs(null);
  });

  it("returns 401 with the error envelope when signed out (AC1)", async () => {
    const res = await analyze("11111111-1111-4111-8111-111111111111");
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      error: { code: "unauthorized", message: expect.any(String) },
    });
  });

  it("classifies every saved requirement against the signed-in user's profile (AC2, AC3, AC4)", async () => {
    signInAs("alice@example.com");
    await putProfile([
      {
        id: S1,
        name: "TypeScript",
        status: "demonstrated",
        evidence: [{ id: E1, text: "Built Career Center" }],
      },
      { id: S2, name: "React", status: "self-reported", evidence: [] },
      { id: S3, name: "Kubernetes", status: "confirmed-gap", evidence: [] },
    ]);
    const id = await createJobWithRequirements([
      ["TypeScript", "required"],
      ["React", "required"],
      ["Kubernetes", "preferred"],
      ["Docker", "required"],
    ]);
    const res = await analyze(id);
    expect(res.status).toBe(200);
    const { data } = await res.json();
    expect(data.targetJobId).toBe(id);
    expect(new Date(data.generatedAt).toString()).not.toBe("Invalid Date");
    expect(data.counts).toEqual({
      demonstrated: 1,
      "self-reported": 1,
      "confirmed-gap": 1,
      unknown: 1,
    });
    const byName = Object.fromEntries(
      data.items.map((i: { requirementName: string }) => [i.requirementName, i]),
    );
    expect(byName.Docker).toMatchObject({ category: "unknown", importance: "required" });
    expect(byName.Docker.clarification).toMatch(/Docker/);
    expect(byName.React.category).toBe("self-reported");
    expect(byName.React.clarification).toBeDefined();
    expect(byName.TypeScript).toMatchObject({ category: "demonstrated", matchedSkillId: S1 });
    expect(byName.TypeScript.clarification).toBeUndefined();
    expect(byName.Kubernetes.category).toBe("confirmed-gap");
    expect(data.items.map((i: { requirementName: string }) => i.requirementName)).toEqual([
      "Docker",
      "React",
      "TypeScript",
      "Kubernetes",
    ]);
  });

  it("never reports a confirmed gap for an empty profile (AC3)", async () => {
    signInAs("alice@example.com");
    const id = await createJobWithRequirements([
      ["TypeScript", "required"],
      ["Go", "preferred"],
    ]);
    const { data } = await (await analyze(id)).json();
    expect(data.items.every((i: { category: string }) => i.category === "unknown")).toBe(true);
    expect(data.counts["confirmed-gap"]).toBe(0);
  });

  it("uses only the signed-in user's profile and hides other users' jobs (AC6)", async () => {
    signInAs("alice@example.com");
    const id = await createJobWithRequirements([["TypeScript", "required"]]);
    signInAs("bob@example.com");
    await putProfile([
      {
        id: S1,
        name: "TypeScript",
        status: "demonstrated",
        evidence: [{ id: E1, text: "Bob's project" }],
      },
    ]);
    expect((await analyze(id)).status).toBe(404);
    signInAs("alice@example.com");
    const { data } = await (await analyze(id)).json();
    expect(data.items[0].category).toBe("unknown"); // Bob's skill never counts for Alice
  });

  it("is computed on every request and reflects profile edits (AC7)", async () => {
    signInAs("alice@example.com");
    const id = await createJobWithRequirements([["TypeScript", "required"]]);
    expect((await (await analyze(id)).json()).data.counts.unknown).toBe(1);
    await putProfile([
      {
        id: S1,
        name: "TypeScript",
        status: "demonstrated",
        evidence: [{ id: E1, text: "Built it" }],
      },
    ]);
    expect((await (await analyze(id)).json()).data.counts).toMatchObject({
      unknown: 0,
      demonstrated: 1,
    });
  });

  it("returns 200 with no items for a job without requirements (AC8)", async () => {
    signInAs("alice@example.com");
    const created = await CREATE_JOB(json("POST", { title: "Empty" }));
    const id = (await created.json()).data.id as string;
    const { data } = await (await analyze(id)).json();
    expect(data.items).toEqual([]);
  });

  it("404s for a missing or non-UUID id (AC6)", async () => {
    signInAs("alice@example.com");
    expect((await analyze("33333333-3333-4333-8333-333333333333")).status).toBe(404);
    expect((await analyze("not-a-uuid")).status).toBe(404);
  });

  it("returns a generic 500 without internals when storage fails (AC9)", async () => {
    signInAs("alice@example.com");
    const id = await createJobWithRequirements([["TypeScript", "required"]]);
    vi.spyOn(getMemoryJobRepository(), "get").mockRejectedValue(new Error("db password=hunter2"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await analyze(id);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("hunter2");
    spy.mockRestore();
  });

  it("returns a generic 500 when profile storage fails", async () => {
    signInAs("profile-failure@example.com");
    const id = await createJobWithRequirements([["React", "required"]]);
    vi.spyOn(getMemoryProfileRepository(), "load").mockRejectedValue(
      new Error("private storage detail"),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await analyze(id);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("private storage detail");
  });
});
