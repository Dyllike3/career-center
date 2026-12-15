// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, cookiesMock } from "@/test/cookies";

vi.mock("next/headers", () => cookiesMock);

import type { Profile } from "@/lib/profile";
import { DEV_SESSION_COOKIE } from "@/server/auth";
import { getMemoryProfileRepository, resetMemoryBackend } from "@/server/db/memory";
import * as experienceItem from "./[id]/route";
import * as experiences from "./route";
import * as projectItem from "../projects/[id]/route";
import * as projects from "../projects/route";
import * as profileRoute from "../profile/route";

const aliceId = "dev:alice@example.com";
const TS = "11111111-1111-4111-8111-111111111111";
const aliceProfile: Profile = {
  skills: [{ id: TS, name: "TypeScript", status: "unknown", evidence: [] }],
};

function signInAs(email: string | null) {
  cookieJar.clear();
  if (email) cookieJar.set(DEV_SESSION_COOKIE, email);
}

const req = (method: string, body?: unknown) =>
  new Request("http://localhost/api/x", {
    method,
    headers: { "content-type": "application/json" },
    body: method === "GET" || method === "DELETE" ? undefined : JSON.stringify(body ?? {}),
  });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

const experience = {
  title: "Software Engineering Intern",
  organization: "Example Corp",
  startDate: "2025-06-01",
  endDate: "2025-08-31",
  description: "Built internal dashboards.",
};
const project = {
  name: "Career Center",
  url: "https://example.com/cc",
  skillNames: ["typescript"],
};

async function listExperiences() {
  return (await (await experiences.GET(req("GET"))).json()).data.experiences;
}
async function listProjects() {
  return (await (await projects.GET(req("GET"))).json()).data.projects;
}

describe("/api/experiences and /api/projects", () => {
  beforeEach(async () => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
    resetMemoryBackend();
    await getMemoryProfileRepository().replace(aliceId, aliceProfile);
    signInAs("alice@example.com");
  });

  it("requires sign-in for every endpoint (401)", async () => {
    signInAs(null);
    expect((await experiences.GET(req("GET"))).status).toBe(401);
    expect((await experiences.POST(req("POST", experience))).status).toBe(401);
    expect((await experienceItem.PUT(req("PUT", experience), ctx("x"))).status).toBe(401);
    expect((await experienceItem.DELETE(req("DELETE"), ctx("x"))).status).toBe(401);
    expect((await projects.GET(req("GET"))).status).toBe(401);
    expect((await projects.POST(req("POST", project))).status).toBe(401);
    expect((await projectItem.PUT(req("PUT", project), ctx("x"))).status).toBe(401);
    expect((await projectItem.DELETE(req("DELETE"), ctx("x"))).status).toBe(401);
  });

  it("creates, lists, updates and deletes an experience", async () => {
    expect(await listExperiences()).toEqual([]);
    const res = await experiences.POST(
      req("POST", { ...experience, id: "client-chosen", userId: "someone" }),
    );
    expect(res.status).toBe(200);
    const created = (await res.json()).data;
    expect(created).toMatchObject(experience);
    expect(created.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(await listExperiences()).toEqual([created]);

    const upd = await experienceItem.PUT(
      req("PUT", { ...experience, title: "Engineer", endDate: "" }),
      ctx(created.id),
    );
    expect(upd.status).toBe(200);
    expect((await upd.json()).data).toEqual({
      id: created.id,
      ...experience,
      title: "Engineer",
      endDate: undefined,
    });
    expect((await listExperiences())[0].title).toBe("Engineer");

    expect((await experienceItem.DELETE(req("DELETE"), ctx(created.id))).status).toBe(200);
    expect(await listExperiences()).toEqual([]);
  });

  it("creates a project linked to profile skills (profile spelling) without changing the skill", async () => {
    const res = await projects.POST(req("POST", project));
    expect(res.status).toBe(200);
    const created = (await res.json()).data;
    expect(created.skillNames).toEqual(["TypeScript"]);
    expect(await listProjects()).toEqual([created]);
    // Linking a project is not evidence: the skill's status and evidence are untouched.
    expect(await getMemoryProfileRepository().load(aliceId)).toEqual(aliceProfile);
  });

  it("rejects links to skills that are not in the user's profile (400)", async () => {
    const res = await projects.POST(req("POST", { ...project, skillNames: ["Kubernetes"] }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("validation_failed");
    expect(body.error.fields.skillNames).toMatch(/Kubernetes/);
    expect(await listProjects()).toEqual([]);
  });

  it("updates and deletes a project", async () => {
    const created = (await (await projects.POST(req("POST", project))).json()).data;
    const upd = await projectItem.PUT(
      req("PUT", { name: "Career Center v2", skillNames: [] }),
      ctx(created.id),
    );
    expect((await upd.json()).data).toEqual({
      id: created.id,
      name: "Career Center v2",
      skillNames: [],
    });
    expect((await projectItem.DELETE(req("DELETE"), ctx(created.id))).status).toBe(200);
    expect(await listProjects()).toEqual([]);
  });

  it("validates input with per-field messages (400)", async () => {
    const res = await experiences.POST(
      req("POST", { title: "", organization: "Example Corp", startDate: "2026-02-30" }),
    );
    expect(res.status).toBe(400);
    const { error } = await res.json();
    expect(error.code).toBe("validation_failed");
    expect(Object.keys(error.fields).sort()).toEqual(["startDate", "title"]);
    expect(
      (await projects.POST(req("POST", { name: "P", url: "javascript:alert(1)" }))).status,
    ).toBe(400);
  });

  it("unknown ids → 404 for update and delete", async () => {
    const id = "99999999-9999-4999-8999-999999999999";
    expect((await experienceItem.PUT(req("PUT", experience), ctx(id))).status).toBe(404);
    expect((await experienceItem.DELETE(req("DELETE"), ctx(id))).status).toBe(404);
    expect((await projectItem.PUT(req("PUT", { name: "P" }), ctx("not-a-uuid"))).status).toBe(404);
    expect((await projectItem.DELETE(req("DELETE"), ctx(id))).status).toBe(404);
  });

  it("isolation: user B cannot read, update or delete user A's records (404)", async () => {
    const exp = (await (await experiences.POST(req("POST", experience))).json()).data;
    const proj = (await (await projects.POST(req("POST", project))).json()).data;

    signInAs("bob@example.com");
    expect(await listExperiences()).toEqual([]);
    expect(await listProjects()).toEqual([]);
    expect(
      (await experienceItem.PUT(req("PUT", { ...experience, title: "Hacked" }), ctx(exp.id)))
        .status,
    ).toBe(404);
    expect((await experienceItem.DELETE(req("DELETE"), ctx(exp.id))).status).toBe(404);
    expect((await projectItem.PUT(req("PUT", { name: "Hacked" }), ctx(proj.id))).status).toBe(404);
    expect((await projectItem.DELETE(req("DELETE"), ctx(proj.id))).status).toBe(404);

    signInAs("alice@example.com");
    expect(await listExperiences()).toEqual([exp]);
    expect(await listProjects()).toEqual([proj]);
  });

  it("enforces at most 100 experiences per user (400)", async () => {
    for (let i = 0; i < 100; i++) {
      expect(
        (await experiences.POST(req("POST", { title: `Role ${i}`, organization: "Example Corp" })))
          .status,
      ).toBe(200);
    }
    const res = await experiences.POST(
      req("POST", { title: "One too many", organization: "Example Corp" }),
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error.message).toMatch(/100/);
  });

  it("enforces at most 100 projects per user (400) (review E1)", async () => {
    for (let i = 0; i < 100; i++) {
      expect((await projects.POST(req("POST", { name: `Project ${i}` }))).status).toBe(200);
    }
    const res = await projects.POST(req("POST", { name: "One too many" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.message).toMatch(/100/);
    expect(await listProjects()).toHaveLength(100);
  });

  it("changing a project's links on update does not change the profile (review E3)", async () => {
    await getMemoryProfileRepository().replace(aliceId, {
      skills: [
        ...aliceProfile.skills,
        {
          id: "22222222-2222-4222-8222-222222222222",
          name: "React",
          status: "unknown",
          evidence: [],
        },
      ],
    });
    const before = await getMemoryProfileRepository().load(aliceId);
    const created = (await (await projects.POST(req("POST", project))).json()).data;
    const upd = await projectItem.PUT(
      req("PUT", { name: "Career Center", skillNames: ["react"] }),
      ctx(created.id),
    );
    expect(upd.status).toBe(200);
    expect((await upd.json()).data.skillNames).toEqual(["React"]);
    expect(await getMemoryProfileRepository().load(aliceId)).toEqual(before);
  });

  it("an unrelated edit keeps a link whose skill was removed from the profile; new unknown links still fail (review L1)", async () => {
    const created = (await (await projects.POST(req("POST", project))).json()).data;
    await getMemoryProfileRepository().replace(aliceId, { skills: [] });

    const upd = await projectItem.PUT(
      req("PUT", {
        name: "Career Center",
        description: "Now with notes.",
        skillNames: ["TypeScript"],
      }),
      ctx(created.id),
    );
    expect(upd.status).toBe(200);
    expect((await upd.json()).data).toMatchObject({
      description: "Now with notes.",
      skillNames: ["TypeScript"],
    });

    const bad = await projectItem.PUT(
      req("PUT", { name: "Career Center", skillNames: ["TypeScript", "Go"] }),
      ctx(created.id),
    );
    expect(bad.status).toBe(400);
    expect((await bad.json()).error.fields.skillNames).toMatch(/Go/);
  });

  it("renaming a skill on the profile updates the projects linked to it (PROF-3)", async () => {
    const created = await projects.POST(req("POST", project));
    expect(created.status).toBe(200);
    // Bob has a project linked to his own "TypeScript"; Alice's rename must not touch it.
    signInAs("bob@example.com");
    await getMemoryProfileRepository().replace("dev:bob@example.com", aliceProfile);
    await projects.POST(req("POST", project));
    signInAs("alice@example.com");

    const renamed = {
      skills: [{ id: TS, name: "TypeScript 5", status: "unknown", evidence: [] }],
    };
    const res = await profileRoute.PUT(req("PUT", { profile: renamed }));
    expect(res.status).toBe(200);
    expect((await listProjects())[0].skillNames).toEqual(["TypeScript 5"]);

    signInAs("bob@example.com");
    expect((await listProjects())[0].skillNames).toEqual(["TypeScript"]);
  });

  it("a rejected profile save leaves project links unchanged (PROF-3)", async () => {
    await projects.POST(req("POST", project));
    const invalid = { skills: [{ id: TS, name: "", status: "unknown", evidence: [] }] };
    expect((await profileRoute.PUT(req("PUT", { profile: invalid }))).status).toBe(400);
    expect((await listProjects())[0].skillNames).toEqual(["TypeScript"]);
  });
});
