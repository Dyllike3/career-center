// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUser, TargetJob } from "@/lib/contracts";
import type { Profile } from "@/lib/profile";
import { getMemoryJobRepository, resetMemoryJobs } from "@/server/db/jobs/memory";
import type { JobRepository } from "@/server/db/jobs/types";
import { createJobGapAnalysisService } from "./jobGapAnalysisService";

const alice: AuthUser = { id: "aaaaaaaa-0000-4000-8000-000000000001", email: "alice@example.com" };
const bob: AuthUser = { id: "bbbbbbbb-0000-4000-8000-000000000002", email: "bob@example.com" };
const JOB_ID = "11111111-1111-4111-8111-111111111111";
const NOW = "2026-12-13T12:00:00.000Z";

const job: TargetJob = {
  id: JOB_ID,
  title: "Frontend Engineer",
  requirements: [
    { id: "r1", name: "TypeScript", importance: "required" },
    { id: "r2", name: "Docker", importance: "preferred" },
  ],
  createdAt: "2026-12-13T10:00:00.000Z",
};
const profileWith = (...names: string[]): Profile => ({
  skills: names.map((name, i) => ({
    id: `s${i}`,
    name,
    status: "demonstrated" as const,
    evidence: [{ id: `e${i}`, text: "Built it" }],
  })),
});
const profiles = (p: Profile) => ({ load: vi.fn(async () => p) });
const serviceFor = (user: AuthUser, p: Profile, repo: JobRepository = getMemoryJobRepository()) =>
  createJobGapAnalysisService(repo, profiles(p), user, { now: () => NOW });

describe("jobGapAnalysisService", () => {
  beforeEach(() => resetMemoryJobs());

  it("analyzes the user's own job against the user's profile (AC2, AC3)", async () => {
    await getMemoryJobRepository().create(alice.id, job);
    const result = await serviceFor(alice, profileWith("TypeScript")).analyze(JOB_ID);
    expect(result.ok && result.value.items.map((i) => [i.requirementName, i.category])).toEqual([
      ["TypeScript", "demonstrated"],
      ["Docker", "unknown"],
    ]);
    expect(result.ok && result.value.generatedAt).toBe(NOW);
  });

  it("answers not_found for a missing job, a non-UUID id, and another user's job (AC6)", async () => {
    await getMemoryJobRepository().create(alice.id, job);
    expect(await serviceFor(bob, profileWith("TypeScript")).analyze(JOB_ID)).toEqual({
      ok: false,
      kind: "not_found",
    });
    expect(await serviceFor(alice, profileWith()).analyze("nope")).toEqual({
      ok: false,
      kind: "not_found",
    });
    expect(
      await serviceFor(alice, profileWith()).analyze("33333333-3333-4333-8333-333333333333"),
    ).toEqual({ ok: false, kind: "not_found" });
  });

  it("loads the profile only after the job is found (AC6)", async () => {
    const p = profiles(profileWith("TypeScript"));
    const svc = createJobGapAnalysisService(getMemoryJobRepository(), p, bob, { now: () => NOW });
    await getMemoryJobRepository().create(alice.id, job);
    await svc.analyze(JOB_ID);
    expect(p.load).not.toHaveBeenCalled();
  });

  it("reflects profile changes on the next call and writes nothing (AC7)", async () => {
    const repo = getMemoryJobRepository();
    await repo.create(alice.id, job);
    const spies = {
      create: vi.spyOn(repo, "create"),
      update: vi.spyOn(repo, "update"),
      delete: vi.spyOn(repo, "delete"),
      add: vi.spyOn(repo, "addRequirements"),
      remove: vi.spyOn(repo, "removeRequirement"),
    };
    const before = await serviceFor(alice, profileWith(), repo).analyze(JOB_ID);
    const after = await serviceFor(alice, profileWith("Docker"), repo).analyze(JOB_ID);
    expect(before.ok && before.value.counts.unknown).toBe(2);
    expect(after.ok && after.value.counts).toMatchObject({ unknown: 1, demonstrated: 1 });
    for (const spy of Object.values(spies)) expect(spy).not.toHaveBeenCalled();
  });

  it("handles a job without requirements (AC8)", async () => {
    await getMemoryJobRepository().create(alice.id, { ...job, requirements: [] });
    const result = await serviceFor(alice, profileWith("TypeScript")).analyze(JOB_ID);
    expect(result.ok && result.value.items).toEqual([]);
  });

  it("propagates storage errors for the route to turn into a generic 500 (AC9)", async () => {
    const repo = getMemoryJobRepository();
    vi.spyOn(repo, "get").mockRejectedValue(new Error("db down: secret detail"));
    await expect(serviceFor(alice, profileWith(), repo).analyze(JOB_ID)).rejects.toThrow(/db down/);
  });
});
