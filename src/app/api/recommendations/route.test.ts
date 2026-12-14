// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, cookiesMock } from "@/test/cookies";
vi.mock("next/headers", () => cookiesMock);
import { GET, POST } from "./route";
import { DEV_SESSION_COOKIE } from "@/server/auth";
import { getMemoryJobRepository, resetMemoryJobs } from "@/server/db/jobs/memory";
import {
  getMemoryProfileRepository,
  getMemoryProjectRepository,
  resetMemoryBackend,
} from "@/server/db/memory";
import { memoryPortfolio, resetPortfolio } from "@/server/db/portfolio";
import { getCurrentUser } from "@/server/auth";
const id = "aaaaaaaa-0000-4000-8000-000000000001";
const reqId = "aaaaaaaa-0000-4000-8000-000000000002";
const signIn = (email = "alice.portfolio@example.com") => {
  cookieJar.clear();
  cookieJar.set(DEV_SESSION_COOKIE, email);
};
const get = (query = "") => GET(new Request(`http://localhost/api/recommendations${query}`));
const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/recommendations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
async function seed() {
  signIn();
  const user = (await getCurrentUser())!;
  await getMemoryJobRepository().create(user.id, {
    id,
    title: "Developer",
    createdAt: "2026-12-13T00:00:00Z",
    requirements: [{ id: reqId, name: "SQL", importance: "required" }],
  });
  return user;
}
describe("portfolio API", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
    cookieJar.clear();
    resetPortfolio();
    resetMemoryBackend();
    resetMemoryJobs();
  });
  it("requires a session for reads and writes", async () => {
    expect((await get()).status).toBe(401);
    expect((await post({})).status).toBe(401);
  });
  it("only saves explicitly selected current proposals, persists and deduplicates", async () => {
    await seed();
    const proposals = (await (await get(`?targetJobId=${id}`)).json()).data;
    expect(proposals).toHaveLength(1);
    expect(proposals[0].kind).toBe("add-evidence");
    expect((await (await get()).json()).data).toEqual([]);
    const body = { targetJobId: id, proposalIds: [proposals[0].id], userId: "forged" };
    expect((await post(body)).status).toBe(200);
    expect((await post(body)).status).toBe(200);
    expect((await (await get()).json()).data).toHaveLength(1);
    signIn("bob.portfolio@example.com");
    expect((await (await get()).json()).data).toEqual([]);
    expect((await get(`?targetJobId=${id}`)).status).toBe(404);
    expect((await post(body)).status).toBe(404);
  });
  it("prefers an owned existing project only for confirmed gaps", async () => {
    const user = await seed();
    await getMemoryProfileRepository().replace(user.id, {
      skills: [{ id, name: "SQL", status: "confirmed-gap", evidence: [] }],
    });
    await getMemoryProjectRepository().insert(user.id, { id, name: "Demo", skillNames: [" sql "] });
    const proposal = (await (await get(`?targetJobId=${id}`)).json()).data[0];
    expect(proposal.kind).toBe("improve-project");
    expect(proposal.projectId).toBe(id);
  });
  it("rejects stale, forged, invalid IDs and empty selections atomically", async () => {
    await seed();
    expect((await get("?targetJobId=bad")).status).toBe(404);
    expect((await post({ targetJobId: id, proposalIds: [id] })).status).toBe(400);
    expect((await post({ targetJobId: id, proposalIds: [] })).status).toBe(400);
    expect((await (await get()).json()).data).toEqual([]);
  });
  it("rejects a genuinely stale suggestion after profile changes", async () => {
    const user = await seed();
    const before = (await (await get(`?targetJobId=${id}`)).json()).data[0];
    await getMemoryProfileRepository().replace(user.id, {
      skills: [{ id, name: "SQL", status: "confirmed-gap", evidence: [] }],
    });
    expect((await post({ targetJobId: id, proposalIds: [before.id] })).status).toBe(400);
    expect((await (await get()).json()).data).toEqual([]);
    expect((await post({ targetJobId: "bad", proposalIds: [before.id] })).status).toBe(404);
  });
  it("accepts only one of several proposals", async () => {
    const user = await seed();
    await getMemoryJobRepository().addRequirements(user.id, id, [
      { id: "bbbbbbbb-0000-4000-8000-000000000001", name: "Docker", importance: "preferred" },
    ]);
    const proposals = (await (await get(`?targetJobId=${id}`)).json()).data;
    expect(proposals).toHaveLength(2);
    const response = await post({ targetJobId: id, proposalIds: [proposals[1].id] });
    expect((await response.json()).data.map((p: { id: string }) => p.id)).toEqual([
      proposals[1].id,
    ]);
  });
  it("rejects malformed transport and oversized requests", async () => {
    await seed();
    const request = (type: string, body: string) =>
      new Request("http://localhost/api/recommendations", {
        method: "POST",
        headers: { "content-type": type },
        body,
      });
    expect((await POST(request("text/plain", "{}"))).status).toBe(415);
    expect((await POST(request("application/json", "{"))).status).toBe(400);
    expect((await POST(request("application/json", "x".repeat(131073)))).status).toBe(413);
  });
  it("uses generic errors when storage fails", async () => {
    await seed();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(memoryPortfolio(), "list").mockRejectedValue(Error("private detail"));
    const res = await get();
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("private detail");
  });
});

describe("A/B project source integration", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
    cookieJar.clear();
    resetPortfolio();
    resetMemoryBackend();
    resetMemoryJobs();
  });
  it("uses projects created through A's API, invalidates renamed proposals, and isolates the source", async () => {
    const { POST: createProject } = await import("@/app/api/projects/route");
    const { PUT: updateProject } = await import("@/app/api/projects/[id]/route");
    const user = await seed();
    await getMemoryProfileRepository().replace(user.id, {
      skills: [{ id, name: "SQL", status: "confirmed-gap", evidence: [] }],
    });
    const request = (method: string, body: unknown) =>
      new Request("http://localhost/api/projects", {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
    const created = await createProject(
      request("POST", { name: "Shared source demo", skillNames: ["SQL"] }),
    );
    expect(created.status).toBe(200);
    const project = (await created.json()).data;
    const before = (await (await get(`?targetJobId=${id}`)).json()).data[0];
    expect(before).toMatchObject({ kind: "improve-project", projectId: project.id });
    expect(before.title).toContain("Shared source demo");
    expect(
      (
        await updateProject(request("PUT", { name: "Renamed demo", skillNames: ["SQL"] }), {
          params: Promise.resolve({ id: project.id }),
        })
      ).status,
    ).toBe(200);
    expect((await post({ targetJobId: id, proposalIds: [before.id] })).status).toBe(400);
    const current = (await (await get(`?targetJobId=${id}`)).json()).data[0];
    expect(current.title).toContain("Renamed demo");
    expect((await post({ targetJobId: id, proposalIds: [current.id] })).status).toBe(200);
    expect((await getMemoryProfileRepository().load(user.id)).skills[0]).toMatchObject({
      status: "confirmed-gap",
      evidence: [],
    });
    signIn("bob.source@example.com");
    const bob = (await getCurrentUser())!;
    await getMemoryProfileRepository().replace(bob.id, {
      skills: [{ id, name: "SQL", status: "confirmed-gap", evidence: [] }],
    });
    const bobJob = "bbbbbbbb-0000-4000-8000-000000000001";
    await getMemoryJobRepository().create(bob.id, {
      id: bobJob,
      title: "Own target",
      createdAt: "2026-12-13T00:00:00Z",
      requirements: [{ id: reqId, name: "SQL", importance: "required" }],
    });
    const bobSuggestion = (await (await get(`?targetJobId=${bobJob}`)).json()).data[0];
    expect(bobSuggestion.kind).toBe("new-project");
    expect(bobSuggestion.projectId).toBeUndefined();
  });
});
