import { describe, expect, it } from "vitest";
import type { Profile, Skill } from "./profile";
import type { JobRequirement, TargetJob } from "./contracts";
import { analyzeJobGaps } from "./jobGapAnalysis";

const NOW = "2026-12-13T12:00:00.000Z";

const skill = (
  id: string,
  name: string,
  status: Skill["status"],
  evidence: Skill["evidence"] = [],
): Skill => ({ id, name, status, evidence });
const req = (
  id: string,
  name: string,
  importance: JobRequirement["importance"] = "required",
): JobRequirement => ({ id, name, importance });
const job = (requirements: JobRequirement[]): TargetJob => ({
  id: "11111111-1111-4111-8111-111111111111",
  title: "Frontend Engineer",
  requirements,
  createdAt: "2026-12-13T10:00:00.000Z",
});
const proof = [{ id: "e1", text: "Built Career Center in TypeScript" }];

describe("analyzeJobGaps", () => {
  it("returns the job id, the generation time, and one item per requirement (AC2)", () => {
    const result = analyzeJobGaps(
      job([req("r1", "TypeScript"), req("r2", "React")]),
      { skills: [] },
      NOW,
    );
    expect(result.targetJobId).toBe("11111111-1111-4111-8111-111111111111");
    expect(result.generatedAt).toBe(NOW);
    expect(result.items.map((i) => i.requirementId).sort()).toEqual(["r1", "r2"]);
    expect(result.items[0]).toMatchObject({
      requirementName: expect.any(String),
      importance: "required",
    });
  });

  it("classifies a requirement with no profile skill as unknown, never a confirmed gap (AC3)", () => {
    const result = analyzeJobGaps(
      job([req("r1", "Kubernetes"), req("r2", "Docker")]),
      { skills: [] },
      NOW,
    );
    expect(result.items.map((i) => i.category)).toEqual(["unknown", "unknown"]);
    expect(result.counts).toEqual({
      demonstrated: 0,
      "self-reported": 0,
      "confirmed-gap": 0,
      unknown: 2,
    });
  });

  it("carries the matched skill's status and id (AC3)", () => {
    const profile: Profile = {
      skills: [
        skill("s1", "TypeScript", "demonstrated", proof),
        skill("s2", "React", "self-reported", proof),
        skill("s3", "Kubernetes", "confirmed-gap"),
        skill("s4", "Go", "unknown"),
      ],
    };
    const result = analyzeJobGaps(
      job([req("r1", "TypeScript"), req("r2", "React"), req("r3", "Kubernetes"), req("r4", "Go")]),
      profile,
      NOW,
    );
    const byName = Object.fromEntries(result.items.map((i) => [i.requirementName, i]));
    expect(byName.TypeScript).toMatchObject({ category: "demonstrated", matchedSkillId: "s1" });
    expect(byName.React).toMatchObject({ category: "self-reported", matchedSkillId: "s2" });
    expect(byName.Kubernetes).toMatchObject({ category: "confirmed-gap", matchedSkillId: "s3" });
    expect(byName.Go).toMatchObject({ category: "unknown", matchedSkillId: "s4" });
  });

  it("reports demonstrated without any evidence as self-reported (AC3)", () => {
    const result = analyzeJobGaps(
      job([req("r1", "TypeScript")]),
      { skills: [skill("s1", "TypeScript", "demonstrated", [])] },
      NOW,
    );
    expect(result.items[0].category).toBe("self-reported");
  });

  it("matches names ignoring case and surrounding spaces, but not different words (AC3)", () => {
    const profile: Profile = { skills: [skill("s1", "  typescript ", "demonstrated", proof)] };
    const result = analyzeJobGaps(
      job([req("r1", "TypeScript"), req("r2", "Type Script")]),
      profile,
      NOW,
    );
    expect(result.items.map((i) => i.category)).toEqual(["unknown", "demonstrated"]);
  });

  it("gives clarification for unknown and unproven items only (AC4)", () => {
    const profile: Profile = {
      skills: [
        skill("s1", "TypeScript", "demonstrated", proof),
        skill("s2", "React", "self-reported"),
        skill("s3", "Kubernetes", "confirmed-gap"),
      ],
    };
    const result = analyzeJobGaps(
      job([
        req("r1", "TypeScript"),
        req("r2", "React"),
        req("r3", "Kubernetes"),
        req("r4", "Docker"),
      ]),
      profile,
      NOW,
    );
    const byName = Object.fromEntries(result.items.map((i) => [i.requirementName, i]));
    expect(byName.TypeScript.clarification).toBeUndefined();
    expect(byName.Kubernetes.clarification).toBeUndefined();
    expect(byName.React.clarification).toMatch(/React/);
    expect(byName.Docker.clarification).toMatch(/Docker/);
  });

  it("counts every category and the counts add up to the number of items (AC2)", () => {
    const profile: Profile = {
      skills: [
        skill("s1", "A", "demonstrated", proof),
        skill("s2", "B", "self-reported", proof),
        skill("s3", "C", "confirmed-gap"),
      ],
    };
    const result = analyzeJobGaps(
      job([req("1", "A"), req("2", "B"), req("3", "C"), req("4", "D"), req("5", "E")]),
      profile,
      NOW,
    );
    expect(result.counts).toEqual({
      demonstrated: 1,
      "self-reported": 1,
      "confirmed-gap": 1,
      unknown: 2,
    });
    expect(Object.values(result.counts).reduce((a, b) => a + b, 0)).toBe(result.items.length);
  });

  it("orders required before preferred, then unknown, self-reported, confirmed-gap, demonstrated, then saved order (AC5)", () => {
    const profile: Profile = {
      skills: [
        skill("s1", "Demo", "demonstrated", proof),
        skill("s2", "Self", "self-reported", proof),
        skill("s3", "Gap", "confirmed-gap"),
      ],
    };
    const result = analyzeJobGaps(
      job([
        req("1", "Demo", "required"),
        req("2", "Pref unknown", "preferred"),
        req("3", "Gap", "required"),
        req("4", "Unknown b", "required"),
        req("5", "Self", "required"),
        req("6", "Unknown a", "required"),
        req("7", "Demo pref", "preferred"),
      ]),
      { skills: [...profile.skills, skill("s9", "Demo pref", "demonstrated", proof)] },
      NOW,
    );
    expect(result.items.map((i) => i.requirementName)).toEqual([
      "Unknown b",
      "Unknown a",
      "Self",
      "Gap",
      "Demo",
      "Pref unknown",
      "Demo pref",
    ]);
  });

  it("returns no items and zero counts when the job has no requirements (AC8)", () => {
    const result = analyzeJobGaps(
      job([]),
      { skills: [skill("s1", "React", "demonstrated", proof)] },
      NOW,
    );
    expect(result.items).toEqual([]);
    expect(result.counts).toEqual({
      demonstrated: 0,
      "self-reported": 0,
      "confirmed-gap": 0,
      unknown: 0,
    });
  });

  it("does not change its inputs", () => {
    const j = job([req("r1", "React")]);
    const p: Profile = { skills: [skill("s1", "React", "self-reported", proof)] };
    const before = structuredClone({ j, p });
    analyzeJobGaps(j, p, NOW);
    expect({ j, p }).toEqual(before);
  });
});
