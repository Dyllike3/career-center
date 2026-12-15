// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUser } from "@/lib/contracts";
import { JOB_LIMITS } from "@/lib/jobs";
import { getMemoryJobRepository, resetMemoryJobs } from "@/server/db/jobs/memory";
import { createJobService } from "./jobService";

const alice: AuthUser = {
  id: "aaaaaaaa-0000-4000-8000-000000000001",
  email: "alice@example.com",
};
const bob: AuthUser = {
  id: "bbbbbbbb-0000-4000-8000-000000000002",
  email: "bob@example.com",
};

let counter = 0;
const deps = {
  newId: () => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`,
  now: () => new Date(Date.UTC(2026, 11, 13, 10, 0, counter)).toISOString(),
};
const serviceFor = (user: AuthUser) => createJobService(getMemoryJobRepository(), user, deps);

describe("jobService", () => {
  beforeEach(() => {
    resetMemoryJobs();
    counter = 0;
  });

  it("creates a job with a server id, timestamp, and no requirements", async () => {
    const result = await serviceFor(alice).create({
      title: "Frontend Engineer",
      company: "Example Corp",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toMatchObject({
        title: "Frontend Engineer",
        company: "Example Corp",
        requirements: [],
      });
      expect(result.value.id).toMatch(/^[0-9a-f-]{36}$/);
    }
  });

  it("rejects invalid input with field messages and saves nothing", async () => {
    const result = await serviceFor(alice).create({ title: "" });
    expect(result).toMatchObject({ ok: false, kind: "validation" });
    expect(await serviceFor(alice).list()).toEqual([]);
  });

  it("lists newest first", async () => {
    const svc = serviceFor(alice);
    await svc.create({ title: "First" });
    await svc.create({ title: "Second" });
    await svc.create({ title: "Third" });
    expect((await svc.list()).map((j) => j.title)).toEqual(["Third", "Second", "First"]);
  });

  it("isolates users: B cannot list, read, update, or delete A's job", async () => {
    const created = await serviceFor(alice).create({ title: "Secret plans" });
    if (!created.ok) throw new Error("setup failed");
    const id = created.value.id;

    expect(await serviceFor(bob).list()).toEqual([]);
    expect(await serviceFor(bob).get(id)).toEqual({
      ok: false,
      kind: "not_found",
    });
    expect(await serviceFor(bob).update(id, { title: "Hacked" })).toEqual({
      ok: false,
      kind: "not_found",
    });
    expect(await serviceFor(bob).remove(id)).toEqual({
      ok: false,
      kind: "not_found",
    });

    const still = await serviceFor(alice).get(id);
    expect(still).toMatchObject({ ok: true, value: { title: "Secret plans" } });
  });

  it("updates only supplied fields and can clear optional ones", async () => {
    const svc = serviceFor(alice);
    const created = await svc.create({
      title: "T",
      company: "Example Corp",
      url: "https://example.com",
    });
    if (!created.ok) throw new Error("setup failed");
    const updated = await svc.update(created.value.id, {
      title: "T2",
      company: null,
    });
    expect(updated).toMatchObject({
      ok: true,
      value: { title: "T2", url: "https://example.com" },
    });
    if (updated.ok) expect("company" in updated.value).toBe(false);
  });

  it("rejects an invalid patch without changing the stored job", async () => {
    const svc = serviceFor(alice);
    const created = await svc.create({ title: "Keep me" });
    if (!created.ok) throw new Error("setup failed");
    expect(await svc.update(created.value.id, { title: "  " })).toMatchObject({
      ok: false,
      kind: "validation",
    });
    expect(await svc.get(created.value.id)).toMatchObject({
      ok: true,
      value: { title: "Keep me" },
    });
  });

  it("reports not_found for unknown or malformed ids", async () => {
    const svc = serviceFor(alice);
    expect(await svc.get("00000000-0000-4000-8000-0000000000ff")).toEqual({
      ok: false,
      kind: "not_found",
    });
    expect(await svc.get("not-a-uuid")).toEqual({
      ok: false,
      kind: "not_found",
    });
    expect(await svc.remove("not-a-uuid")).toEqual({
      ok: false,
      kind: "not_found",
    });
  });

  it("treats an upper-case uuid like the lower-case one (Postgres compares uuids case-insensitively)", async () => {
    const svc = serviceFor(alice);
    const created = await svc.create({ title: "Case" });
    if (!created.ok) throw new Error("setup failed");
    const upper = created.value.id.toUpperCase();
    expect(await svc.get(upper)).toMatchObject({
      ok: true,
      value: { title: "Case" },
    });
    expect(await svc.update(upper, { title: "Case 2" })).toMatchObject({
      ok: true,
    });
    expect(await svc.remove(upper)).toEqual({ ok: true, value: undefined });
  });

  it("counts jobs with the repository, without loading every row", async () => {
    const repo = getMemoryJobRepository();
    const list = vi.spyOn(repo, "list");
    const svc = createJobService(repo, alice, deps);
    await svc.create({ title: "One" });
    expect(list).not.toHaveBeenCalled();
    expect(await repo.count(alice.id)).toBe(1);
  });

  it("deletes a job", async () => {
    const svc = serviceFor(alice);
    const created = await svc.create({ title: "Gone soon" });
    if (!created.ok) throw new Error("setup failed");
    expect(await svc.remove(created.value.id)).toEqual({
      ok: true,
      value: undefined,
    });
    expect(await svc.list()).toEqual([]);
  });

  it("stops at the per-user limit and saves nothing more", async () => {
    const svc = serviceFor(alice);
    for (let i = 0; i < JOB_LIMITS.maxJobsPerUser; i++) {
      expect((await svc.create({ title: `Job ${i}` })).ok).toBe(true);
    }
    expect(await svc.create({ title: "One too many" })).toMatchObject({
      ok: false,
      kind: "limit",
    });
    expect(await svc.list()).toHaveLength(JOB_LIMITS.maxJobsPerUser);
    // the limit is per user
    expect((await serviceFor(bob).create({ title: "Bob's first" })).ok).toBe(true);
  });
});
