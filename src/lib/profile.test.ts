import { describe, expect, it } from "vitest";
import {
  addEvidence,
  addSkill,
  emptyProfile,
  findDuplicate,
  parseProfile,
  removeEvidence,
  removeSkill,
  serializeProfile,
  updateSkill,
  type Profile,
  type Result,
} from "./profile";
import { PROFILE_LIMITS, validateProfileInput } from "./profileInput";

function unwrap(r: Result<Profile>): Profile {
  if (!r.ok) throw new Error(`expected ok, got: ${r.error}`);
  return r.value;
}

function withSkill(name = "TypeScript"): Profile {
  return unwrap(addSkill(emptyProfile(), { name, status: "self-reported" }, "s1"));
}

describe("addSkill", () => {
  it("adds a trimmed skill with no evidence", () => {
    const p = unwrap(addSkill(emptyProfile(), { name: "  React  ", status: "unknown" }, "id1"));
    expect(p.skills).toEqual([{ id: "id1", name: "React", status: "unknown", evidence: [] }]);
  });

  it.each(["", "   ", "\t\n"])("rejects empty or whitespace-only name %j", (name) => {
    const r = addSkill(emptyProfile(), { name, status: "unknown" }, "id1");
    expect(r).toEqual({ ok: false, error: "Skill name is required." });
  });

  it("rejects duplicates case-insensitively after trimming", () => {
    const r = addSkill(
      withSkill("TypeScript"),
      { name: "  typescript ", status: "unknown" },
      "id2",
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/already in your profile/);
  });

  it("does not allow demonstrated without evidence", () => {
    const r = addSkill(emptyProfile(), { name: "Go", status: "demonstrated" }, "id1");
    expect(r.ok).toBe(false);
  });

  it("allows confirmed-gap only when explicitly chosen", () => {
    const p = unwrap(addSkill(emptyProfile(), { name: "Rust", status: "confirmed-gap" }, "id1"));
    expect(p.skills[0].status).toBe("confirmed-gap");
  });
});

describe("updateSkill", () => {
  it("edits name and status", () => {
    const p = unwrap(updateSkill(withSkill(), "s1", { name: " TS ", status: "unknown" }));
    expect(p.skills[0]).toMatchObject({ name: "TS", status: "unknown" });
  });

  it("allows keeping the same name (not a duplicate of itself)", () => {
    const r = updateSkill(withSkill("TypeScript"), "s1", { name: "typescript", status: "unknown" });
    expect(r.ok).toBe(true);
  });

  it("rejects renaming to another skill's name", () => {
    let p = withSkill("TypeScript");
    p = unwrap(addSkill(p, { name: "React", status: "unknown" }, "s2"));
    expect(updateSkill(p, "s2", { name: "TYPESCRIPT", status: "unknown" }).ok).toBe(false);
  });

  it("rejects whitespace-only names", () => {
    expect(updateSkill(withSkill(), "s1", { name: "  ", status: "unknown" }).ok).toBe(false);
  });

  it("allows demonstrated only once evidence exists", () => {
    const p = withSkill();
    expect(updateSkill(p, "s1", { name: "TypeScript", status: "demonstrated" }).ok).toBe(false);
    const withEv = unwrap(addEvidence(p, "s1", { text: "Built Career Center" }, "e1"));
    const r = unwrap(updateSkill(withEv, "s1", { name: "TypeScript", status: "demonstrated" }));
    expect(r.skills[0].status).toBe("demonstrated");
  });

  it("errors on an unknown skill id", () => {
    expect(updateSkill(withSkill(), "nope", { name: "X", status: "unknown" }).ok).toBe(false);
  });
});

describe("removeSkill", () => {
  it("removes only the given skill", () => {
    let p = withSkill("TypeScript");
    p = unwrap(addSkill(p, { name: "React", status: "unknown" }, "s2"));
    expect(removeSkill(p, "s1").skills.map((s) => s.name)).toEqual(["React"]);
  });
});

describe("evidence", () => {
  it("adds evidence with optional URL, trimming input", () => {
    let p = unwrap(addEvidence(withSkill(), "s1", { text: " Course ", url: "  " }, "e1"));
    p = unwrap(addEvidence(p, "s1", { text: "Repo", url: " https://example.com " }, "e2"));
    expect(p.skills[0].evidence).toEqual([
      { id: "e1", text: "Course" },
      { id: "e2", text: "Repo", url: "https://example.com" },
    ]);
  });

  it("rejects blank evidence text", () => {
    expect(addEvidence(withSkill(), "s1", { text: "  " }, "e1").ok).toBe(false);
  });

  it("removes an evidence item without changing status when others remain", () => {
    let p = unwrap(addEvidence(withSkill(), "s1", { text: "A" }, "e1"));
    p = unwrap(addEvidence(p, "s1", { text: "B" }, "e2"));
    p = unwrap(updateSkill(p, "s1", { name: "TypeScript", status: "demonstrated" }));
    const r = removeEvidence(p, "s1", "e1");
    expect(r.downgradedFrom).toBeUndefined();
    expect(r.profile.skills[0].status).toBe("demonstrated");
    expect(r.profile.skills[0].evidence.map((e) => e.id)).toEqual(["e2"]);
  });

  it("downgrades demonstrated to self-reported (never confirmed-gap) when the last evidence is removed", () => {
    let p = unwrap(addEvidence(withSkill(), "s1", { text: "A" }, "e1"));
    p = unwrap(updateSkill(p, "s1", { name: "TypeScript", status: "demonstrated" }));
    const r = removeEvidence(p, "s1", "e1");
    expect(r.downgradedFrom).toBe("demonstrated");
    expect(r.profile.skills[0].status).toBe("self-reported");
    expect(r.profile.skills[0].status).not.toBe("confirmed-gap");
    expect(r.profile.skills[0].evidence).toEqual([]);
  });

  it("leaves non-demonstrated statuses alone when last evidence is removed", () => {
    let p = unwrap(addEvidence(withSkill(), "s1", { text: "A" }, "e1"));
    p = unwrap(updateSkill(p, "s1", { name: "TypeScript", status: "unknown" }));
    const r = removeEvidence(p, "s1", "e1");
    expect(r.downgradedFrom).toBeUndefined();
    expect(r.profile.skills[0].status).toBe("unknown");
  });
});

describe("findDuplicate", () => {
  it("matches normalized names and respects excludeId", () => {
    const p = withSkill("TypeScript");
    expect(findDuplicate(p, " TYPESCRIPT ")?.id).toBe("s1");
    expect(findDuplicate(p, "typescript", "s1")).toBeUndefined();
  });
});

describe("parseProfile / serializeProfile", () => {
  it("round-trips a profile", () => {
    const p = unwrap(addEvidence(withSkill(), "s1", { text: "A", url: "https://x.dev" }, "e1"));
    expect(parseProfile(serializeProfile(p))).toEqual(p);
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["empty string", ""],
    ["invalid JSON", "{not json"],
    ["JSON null", "null"],
    ["a number", "42"],
    ["an array", "[]"],
    ["skills not an array", '{"skills":"nope"}'],
  ])("falls back to an empty profile for %s", (_label, raw) => {
    expect(parseProfile(raw)).toEqual({ skills: [] });
  });

  it("drops malformed skills and evidence but keeps valid ones", () => {
    const raw = JSON.stringify({
      skills: [
        {
          id: "a",
          name: "Valid",
          status: "self-reported",
          evidence: [{ id: "e", text: "ok" }, { id: 1 }, "x"],
        },
        { id: "b", name: "   ", status: "unknown" },
        { name: "No id" },
        42,
        null,
      ],
    });
    expect(parseProfile(raw)).toEqual({
      skills: [
        { id: "a", name: "Valid", status: "self-reported", evidence: [{ id: "e", text: "ok" }] },
      ],
    });
  });

  it("treats unrecognized statuses as unknown, never as a gap", () => {
    const raw = JSON.stringify({
      skills: [{ id: "a", name: "X", status: "expert", evidence: [] }],
    });
    expect(parseProfile(raw).skills[0].status).toBe("unknown");
  });

  it("does not trust stored demonstrated without evidence", () => {
    const raw = JSON.stringify({
      skills: [{ id: "a", name: "X", status: "demonstrated", evidence: [] }],
    });
    expect(parseProfile(raw).skills[0].status).toBe("self-reported");
  });

  it("drops stored duplicates (by normalized name or id)", () => {
    const raw = JSON.stringify({
      skills: [
        { id: "a", name: "React", status: "unknown" },
        { id: "b", name: " react ", status: "unknown" },
        { id: "a", name: "Vue", status: "unknown" },
      ],
    });
    expect(parseProfile(raw).skills.map((s) => s.name)).toEqual(["React"]);
  });
});

// PROF-1 (live QA 2026-12-14): the client must reject what the server's
// validateProfileInput rejects, or one bad item blocks every later save.
describe("client rules match the server (PROF-1)", () => {
  const LINK_MESSAGE = "Link must start with http:// or https://.";

  it.each([
    "not a url",
    "javascript:alert(1)",
    "ftp://example.com/x",
    "http:example.com",
    "www.example.com",
  ])("rejects the evidence link %j with the server's message", (url) => {
    expect(addEvidence(withSkill(), "s1", { text: "Repo", url }, "e1")).toEqual({
      ok: false,
      error: LINK_MESSAGE,
    });
  });

  it("accepts http and https links", () => {
    let p = unwrap(addEvidence(withSkill(), "s1", { text: "A", url: "http://example.com" }, "e1"));
    p = unwrap(addEvidence(p, "s1", { text: "B", url: "HTTPS://Example.com/path?q=1" }, "e2"));
    expect(p.skills[0].evidence.map((e) => e.url)).toEqual([
      "http://example.com",
      "HTTPS://Example.com/path?q=1",
    ]);
  });

  it("rejects a link longer than the server allows", () => {
    const url = "https://example.com/" + "a".repeat(PROFILE_LIMITS.maxUrlLength);
    expect(addEvidence(withSkill(), "s1", { text: "Repo", url }, "e1")).toEqual({
      ok: false,
      error: `Link must be at most ${PROFILE_LIMITS.maxUrlLength} characters.`,
    });
  });

  it("rejects an evidence description longer than the server allows", () => {
    const text = "x".repeat(PROFILE_LIMITS.maxEvidenceTextLength + 1);
    expect(addEvidence(withSkill(), "s1", { text }, "e1")).toEqual({
      ok: false,
      error: `Evidence description must be at most ${PROFILE_LIMITS.maxEvidenceTextLength} characters.`,
    });
  });

  it("rejects skill names longer than the server allows, on add and on rename", () => {
    const name = "x".repeat(PROFILE_LIMITS.maxNameLength + 1);
    const message = `Skill name must be at most ${PROFILE_LIMITS.maxNameLength} characters.`;
    expect(addSkill(emptyProfile(), { name, status: "unknown" }, "s9")).toEqual({
      ok: false,
      error: message,
    });
    expect(updateSkill(withSkill(), "s1", { name, status: "unknown" })).toEqual({
      ok: false,
      error: message,
    });
  });

  it("every profile the domain functions accept also passes the server validator", () => {
    const S = "11111111-1111-4111-8111-111111111111";
    const tries: Array<{ text: string; url?: string }> = [
      { text: "Course project", url: "https://example.com/a" },
      { text: "Bad link", url: "not a url" },
      { text: "Script link", url: "javascript:alert(1)" },
      { text: "x".repeat(PROFILE_LIMITS.maxEvidenceTextLength + 1) },
      { text: "Plain" },
    ];
    let p = unwrap(addSkill(emptyProfile(), { name: "Python", status: "self-reported" }, S));
    tries.forEach((input, i) => {
      const r = addEvidence(p, S, input, `2222222${i}-2222-4222-8222-222222222222`);
      if (r.ok) p = r.value;
    });
    expect(validateProfileInput({ skills: p.skills })).toMatchObject({ ok: true });
    expect(p.skills[0].evidence.map((e) => e.text)).toEqual(["Course project", "Plain"]);
  });
});

describe("client count limits match the server (review R3)", () => {
  const SKILLS_MESSAGE = "A profile can have at most 200 skills.";
  const EVIDENCE_MESSAGE = "A skill can have at most 50 evidence items.";

  it("refuses a 201st skill with the server's message", () => {
    const full: Profile = {
      skills: Array.from({ length: 200 }, (_, i) => ({
        id: `s${i}`,
        name: `Skill ${i}`,
        status: "unknown" as const,
        evidence: [],
      })),
    };
    expect(addSkill(full, { name: "One more", status: "unknown" }, "x")).toEqual({
      ok: false,
      error: SKILLS_MESSAGE,
    });
    const over = {
      skills: [...full.skills, { id: "x", name: "One more", status: "unknown", evidence: [] }],
    };
    expect(validateProfileInput(over)).toMatchObject({
      ok: false,
      fields: { skills: SKILLS_MESSAGE },
    });
  });

  it("refuses a 51st evidence item with the server's message", () => {
    let p = withSkill();
    for (let i = 0; i < 50; i++) p = unwrap(addEvidence(p, "s1", { text: `Item ${i}` }, `e${i}`));
    expect(addEvidence(p, "s1", { text: "One more" }, "e50")).toEqual({
      ok: false,
      error: EVIDENCE_MESSAGE,
    });
    const over = {
      skills: [
        { ...p.skills[0], evidence: [...p.skills[0].evidence, { id: "e50", text: "One more" }] },
      ],
    };
    expect(validateProfileInput(over)).toMatchObject({
      ok: false,
      fields: { "skills.0.evidence": EVIDENCE_MESSAGE },
    });
  });
});
