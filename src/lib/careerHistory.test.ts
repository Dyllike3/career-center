import { describe, expect, it } from "vitest";
import {
  HISTORY_LIMITS,
  hasSkillRenames,
  isIsoDate,
  renameSkillLinks,
  resolveSkillLinks,
  validateExperienceInput,
  validateProjectInput,
} from "./careerHistory";
import type { Profile } from "./profile";

describe("isIsoDate", () => {
  it("accepts real calendar dates in YYYY-MM-DD only", () => {
    expect(isIsoDate("2024-02-29")).toBe(true);
    expect(isIsoDate("2026-12-13")).toBe(true);
    for (const bad of ["2023-02-29", "2026-13-01", "2026-1-1", "13/12/2026", "", 20261213, null]) {
      expect(isIsoDate(bad)).toBe(false);
    }
  });
});

describe("validateExperienceInput", () => {
  it("accepts a full experience and trims text; empty optional fields are dropped", () => {
    expect(
      validateExperienceInput({
        title: "  Software Engineering Intern ",
        organization: " Example Corp ",
        startDate: "2025-06-01",
        endDate: "",
        description: "  Built internal dashboards. ",
      }),
    ).toEqual({
      ok: true,
      value: {
        title: "Software Engineering Intern",
        organization: "Example Corp",
        startDate: "2025-06-01",
        description: "Built internal dashboards.",
      },
    });
  });

  it("requires title and organization", () => {
    const r = validateExperienceInput({ title: " ", organization: "" });
    expect(r).toMatchObject({
      ok: false,
      fields: { title: expect.any(String), organization: expect.any(String) },
    });
  });

  it("enforces length limits", () => {
    const long = "x".repeat(HISTORY_LIMITS.maxTitleLength + 1);
    expect(validateExperienceInput({ title: long, organization: "Example Corp" })).toMatchObject({
      ok: false,
      fields: { title: expect.stringMatching(/200/) },
    });
    const desc = "x".repeat(HISTORY_LIMITS.maxDescriptionLength + 1);
    expect(
      validateExperienceInput({ title: "Intern", organization: "Example Corp", description: desc }),
    ).toMatchObject({
      ok: false,
      fields: { description: expect.stringMatching(/4000/) },
    });
  });

  it("rejects invalid dates and an end date before the start date", () => {
    expect(
      validateExperienceInput({ title: "A", organization: "B", startDate: "2026-02-30" }),
    ).toMatchObject({
      ok: false,
      fields: { startDate: expect.any(String) },
    });
    expect(
      validateExperienceInput({
        title: "A",
        organization: "B",
        startDate: "2026-05-01",
        endDate: "2026-04-30",
      }),
    ).toMatchObject({ ok: false, fields: { endDate: expect.stringMatching(/start/i) } });
  });

  it("rejects non-objects and wrong types", () => {
    expect(validateExperienceInput(null).ok).toBe(false);
    expect(validateExperienceInput([]).ok).toBe(false);
    expect(validateExperienceInput({ title: 5, organization: "B" }).ok).toBe(false);
  });

  it("ignores fields it does not know (e.g. id, userId)", () => {
    const r = validateExperienceInput({
      id: "x",
      userId: "someone",
      title: "A",
      organization: "B",
    });
    expect(r).toEqual({ ok: true, value: { title: "A", organization: "B" } });
  });
});

describe("validateProjectInput", () => {
  it("accepts a project, trims, and de-duplicates skill links case-insensitively", () => {
    expect(
      validateProjectInput({
        name: " Career Center ",
        description: "Evidence-based career planner",
        url: "https://example.com/career-center",
        skillNames: ["TypeScript", " typescript ", "React"],
      }),
    ).toEqual({
      ok: true,
      value: {
        name: "Career Center",
        description: "Evidence-based career planner",
        url: "https://example.com/career-center",
        skillNames: ["TypeScript", "React"],
      },
    });
  });

  it("defaults skill links to an empty list", () => {
    expect(validateProjectInput({ name: "Side project" })).toEqual({
      ok: true,
      value: { name: "Side project", skillNames: [] },
    });
  });

  it("requires a name and an http(s) URL when a URL is given", () => {
    expect(validateProjectInput({ name: "" })).toMatchObject({
      ok: false,
      fields: { name: expect.any(String) },
    });
    for (const url of [
      "javascript:alert(1)",
      "http:evil.com",
      "ftp://example.com",
      "x".repeat(2001),
    ]) {
      expect(validateProjectInput({ name: "P", url })).toMatchObject({
        ok: false,
        fields: { url: expect.any(String) },
      });
    }
  });

  it("validates the skill link list", () => {
    expect(validateProjectInput({ name: "P", skillNames: "TypeScript" }).ok).toBe(false);
    expect(validateProjectInput({ name: "P", skillNames: [" "] }).ok).toBe(false);
    expect(validateProjectInput({ name: "P", skillNames: ["x".repeat(101)] }).ok).toBe(false);
    const many = Array.from({ length: HISTORY_LIMITS.maxSkillLinks + 1 }, (_, i) => `S${i}`);
    expect(validateProjectInput({ name: "P", skillNames: many })).toMatchObject({
      ok: false,
      fields: { skillNames: expect.stringMatching(/50/) },
    });
  });
});

describe("resolveSkillLinks", () => {
  const profile: Profile = {
    skills: [
      {
        id: "11111111-1111-4111-8111-111111111111",
        name: "TypeScript",
        status: "unknown",
        evidence: [],
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        name: "React",
        status: "self-reported",
        evidence: [],
      },
    ],
  };

  it("maps links to the profile's spelling of each skill", () => {
    expect(resolveSkillLinks(["typescript", "REACT"], profile)).toEqual({
      ok: true,
      value: ["TypeScript", "React"],
    });
  });

  it("fails when a linked skill is not in the user's profile", () => {
    expect(resolveSkillLinks(["TypeScript", "Kubernetes"], profile)).toMatchObject({
      ok: false,
      error: expect.stringMatching(/Kubernetes/),
    });
  });

  it("keeps links the project already had even when the skill left the profile (review L1)", () => {
    expect(resolveSkillLinks(["typescript", "Docker"], profile, ["Docker"])).toEqual({
      ok: true,
      value: ["TypeScript", "Docker"],
    });
    // Only links that were already stored are kept; a new unknown link still fails.
    expect(resolveSkillLinks(["Docker", "Go"], profile, ["Docker"])).toMatchObject({
      ok: false,
      error: expect.stringMatching(/Go/),
    });
  });
});

describe("renameSkillLinks (PROF-3)", () => {
  const skill = (id: string, name: string) =>
    ({ id, name, status: "unknown", evidence: [] }) as Profile["skills"][number];
  const before: Profile = { skills: [skill("a", "Docker"), skill("b", "Python")] };

  it("follows a skill renamed under the same id", () => {
    const after: Profile = { skills: [skill("a", "Docker Engine"), skill("b", "Python")] };
    expect(renameSkillLinks(["Python", "Docker"], before, after)).toEqual([
      "Python",
      "Docker Engine",
    ]);
  });

  it("matches links case-insensitively, as linking does", () => {
    const after: Profile = { skills: [skill("a", "Docker Engine"), skill("b", "Python")] };
    expect(renameSkillLinks(["docker"], before, after)).toEqual(["Docker Engine"]);
  });

  it("returns null when nothing linked was renamed", () => {
    const after: Profile = { skills: [skill("a", "Docker Engine"), skill("b", "Python")] };
    expect(renameSkillLinks(["Python"], before, after)).toBeNull();
    expect(renameSkillLinks(["Docker"], before, before)).toBeNull();
  });

  it("leaves links to removed skills alone (they stay visible to untick)", () => {
    const after: Profile = { skills: [skill("b", "Python")] };
    expect(renameSkillLinks(["Docker", "Python"], before, after)).toBeNull();
  });

  it("does not duplicate a link when the new name was already linked", () => {
    const after: Profile = { skills: [skill("a", "Python")] };
    expect(renameSkillLinks(["Docker", "Python"], before, after)).toEqual(["Python"]);
  });

  it("hasSkillRenames is true only when an id keeps its place under a new name", () => {
    const renamed: Profile = { skills: [skill("a", "Docker Engine"), skill("b", "Python")] };
    expect(hasSkillRenames(before, renamed)).toBe(true);
    expect(hasSkillRenames(before, before)).toBe(false);
    expect(hasSkillRenames(before, { skills: [skill("b", "Python")] })).toBe(false);
    expect(hasSkillRenames(before, { skills: [...before.skills, skill("c", "Go")] })).toBe(false);
  });

  it("handles two skills swapping names", () => {
    const after: Profile = { skills: [skill("a", "Python"), skill("b", "Docker")] };
    expect(renameSkillLinks(["Docker"], before, after)).toEqual(["Python"]);
  });
});
