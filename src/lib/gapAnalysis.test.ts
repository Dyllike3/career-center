import { describe, expect, it } from "vitest";
import {
  addRequirement,
  analyzeGaps,
  classifyRequirement,
  emptyTargetRole,
  parseTargetRole,
  removeRequirement,
  serializeTargetRole,
  setRoleName,
  type TargetRole,
} from "./gapAnalysis";
import type { Profile, Result, Skill } from "./profile";

function unwrap(r: Result<TargetRole>): TargetRole {
  if (!r.ok) throw new Error(`expected ok, got: ${r.error}`);
  return r.value;
}

function skill(name: string, status: Skill["status"], evidence = 0): Skill {
  return {
    id: `s-${name}`,
    name,
    status,
    evidence: Array.from({ length: evidence }, (_, i) => ({ id: `e${i}`, text: `proof ${i}` })),
  };
}

const profile: Profile = {
  skills: [
    skill("TypeScript", "demonstrated", 1),
    skill("React", "self-reported"),
    skill("GraphQL", "self-reported", 1),
    skill("Kubernetes", "confirmed-gap"),
    skill("SQL", "unknown"),
  ],
};

const req = (name: string) => ({ id: `r-${name}`, name });

describe("requirements editing", () => {
  it("adds trimmed requirements and sets the role name", () => {
    let role = setRoleName(emptyTargetRole(), "Frontend Engineer");
    role = unwrap(addRequirement(role, "  TypeScript ", "r1"));
    expect(role).toEqual({
      name: "Frontend Engineer",
      requirements: [{ id: "r1", name: "TypeScript" }],
    });
  });

  it.each(["", "   "])("rejects blank requirement %j", (name) => {
    expect(addRequirement(emptyTargetRole(), name, "r1")).toEqual({
      ok: false,
      error: "Enter a required skill.",
    });
  });

  it("rejects duplicates case-insensitively after trimming", () => {
    const role = unwrap(addRequirement(emptyTargetRole(), "Docker", "r1"));
    const r = addRequirement(role, " docker ", "r2");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/already a requirement/);
  });

  it("removes a requirement by id", () => {
    let role = unwrap(addRequirement(emptyTargetRole(), "A", "r1"));
    role = unwrap(addRequirement(role, "B", "r2"));
    expect(removeRequirement(role, "r1").requirements.map((r) => r.name)).toEqual(["B"]);
  });
});

describe("classification rules", () => {
  it("matches profile skills by normalized name", () => {
    expect(classifyRequirement(req("  typescript "), profile)).toMatchObject({
      category: "demonstrated",
      match: { name: "TypeScript" },
    });
  });

  it.each([
    ["TypeScript", "demonstrated"],
    ["React", "self-reported"],
    ["Kubernetes", "confirmed-gap"],
    ["SQL", "unknown"],
  ] as const)("profile status of %s maps to %s", (name, category) => {
    expect(classifyRequirement(req(name), profile).category).toBe(category);
  });

  it("classifies a required skill missing from the profile as unknown, never confirmed-gap", () => {
    const item = classifyRequirement(req("Docker"), profile);
    expect(item.category).toBe("unknown");
    expect(item.category).not.toBe("confirmed-gap");
    expect(item.match).toBeUndefined();
    expect(item.clarification).toBe(
      "Do you have experience with Docker? Add it to your profile with evidence.",
    );
  });

  it("treats every requirement as unknown with an empty profile", () => {
    const role: TargetRole = { name: "", requirements: [req("TypeScript"), req("Kubernetes")] };
    const a = analyzeGaps(role, { skills: [] });
    expect(a.items.map((i) => i.category)).toEqual(["unknown", "unknown"]);
    expect(a.counts["confirmed-gap"]).toBe(0);
  });

  it("does not trust demonstrated without evidence (treated as self-reported)", () => {
    const p: Profile = { skills: [skill("Go", "demonstrated", 0)] };
    expect(classifyRequirement(req("Go"), p).category).toBe("self-reported");
  });

  it("does not match synonyms or partial names", () => {
    expect(classifyRequirement(req("TS"), profile).category).toBe("unknown");
    expect(classifyRequirement(req("Type Script"), profile).category).toBe("unknown");
  });
});

describe("needs clarification", () => {
  it("includes unknown items and self-reported items without evidence only", () => {
    const role: TargetRole = {
      name: "",
      requirements: ["TypeScript", "React", "GraphQL", "Kubernetes", "SQL", "Docker"].map(req),
    };
    const a = analyzeGaps(role, profile);
    expect(a.needsClarification.map((i) => i.requirement.name)).toEqual(["React", "SQL", "Docker"]);
    expect(a.needsClarification.map((i) => i.clarification)).toEqual([
      "You report React but have no evidence yet. Add a project, course, or link that shows it.",
      "Your profile lists SQL as not yet assessed. Do you have experience with it? Update its status and add evidence.",
      "Do you have experience with Docker? Add it to your profile with evidence.",
    ]);
  });

  it("puts each requirement in exactly one category and counts them", () => {
    const role: TargetRole = {
      name: "",
      requirements: ["TypeScript", "React", "GraphQL", "Kubernetes", "SQL", "Docker"].map(req),
    };
    const a = analyzeGaps(role, profile);
    expect(a.items).toHaveLength(6);
    expect(a.counts).toEqual({
      demonstrated: 1,
      "self-reported": 2,
      "confirmed-gap": 1,
      unknown: 2,
    });
  });
});

describe("parseTargetRole / serializeTargetRole", () => {
  it("round-trips a role", () => {
    const role = unwrap(addRequirement(setRoleName(emptyTargetRole(), "SRE"), "Linux", "r1"));
    expect(parseTargetRole(serializeTargetRole(role))).toEqual(role);
  });

  it.each([
    ["null", null],
    ["empty string", ""],
    ["invalid JSON", "{oops"],
    ["an array", "[]"],
    ["a number", "7"],
  ])("falls back to an empty role for %s", (_label, raw) => {
    expect(parseTargetRole(raw)).toEqual({ name: "", requirements: [] });
  });

  it("drops invalid, blank and duplicate requirements", () => {
    const raw = JSON.stringify({
      name: 42,
      requirements: [
        { id: "a", name: "Docker" },
        { id: "b", name: " docker " },
        { id: "c", name: "  " },
        { id: 1, name: "X" },
        null,
        { id: "a", name: "Linux" },
      ],
    });
    expect(parseTargetRole(raw)).toEqual({ name: "", requirements: [{ id: "a", name: "Docker" }] });
  });
});

describe("target role storage key (PRIV-1)", () => {
  it("is specific to the signed-in user and differs from the old shared key", async () => {
    const { targetRoleStorageKey, LEGACY_TARGET_ROLE_STORAGE_KEY } = await import("./gapAnalysis");
    const a = targetRoleStorageKey("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
    const b = targetRoleStorageKey("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
    expect(a).not.toBe(b);
    expect(a).toContain("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
    expect([a, b]).not.toContain(LEGACY_TARGET_ROLE_STORAGE_KEY);
    expect(LEGACY_TARGET_ROLE_STORAGE_KEY).toBe("career-center:target-role:v1");
  });
});
