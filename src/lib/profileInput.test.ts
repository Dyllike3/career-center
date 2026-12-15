import { describe, expect, it } from "vitest";
import {
  describeProfileFieldErrors,
  isUuid,
  PROFILE_LIMITS,
  validateProfileInput,
} from "./profileInput";

const U1 = "11111111-1111-4111-8111-111111111111";
const U2 = "22222222-2222-4222-8222-222222222222";
const E1 = "33333333-3333-4333-8333-333333333333";

function skill(overrides: Record<string, unknown> = {}) {
  return { id: U1, name: "TypeScript", status: "self-reported", evidence: [], ...overrides };
}

function fieldsOf(raw: unknown) {
  const r = validateProfileInput(raw);
  if (r.ok) throw new Error("expected validation to fail");
  return r.fields;
}

describe("isUuid", () => {
  it("accepts canonical UUIDs and rejects anything else", () => {
    expect(isUuid(U1)).toBe(true);
    expect(isUuid(U1.toUpperCase())).toBe(true);
    expect(isUuid("abc")).toBe(false);
    expect(isUuid(`${U1}x`)).toBe(false);
    expect(isUuid(42)).toBe(false);
  });
});

describe("validateProfileInput", () => {
  it("accepts a valid profile and trims names, evidence text, and URLs", () => {
    const r = validateProfileInput({
      skills: [
        skill({
          name: "  TypeScript ",
          status: "demonstrated",
          evidence: [{ id: E1, text: " Built Career Center ", url: " https://example.com/x " }],
        }),
        skill({ id: U2, name: "SQL", status: "unknown" }),
      ],
    });
    expect(r).toEqual({
      ok: true,
      value: {
        skills: [
          {
            id: U1,
            name: "TypeScript",
            status: "demonstrated",
            evidence: [{ id: E1, text: "Built Career Center", url: "https://example.com/x" }],
          },
          { id: U2, name: "SQL", status: "unknown", evidence: [] },
        ],
      },
    });
  });

  it("accepts an empty profile", () => {
    expect(validateProfileInput({ skills: [] })).toEqual({ ok: true, value: { skills: [] } });
  });

  it("drops empty optional URLs instead of storing blank strings", () => {
    const r = validateProfileInput({
      skills: [skill({ evidence: [{ id: E1, text: "x", url: "  " }] })],
    });
    expect(r.ok && r.value.skills[0].evidence[0]).toEqual({ id: E1, text: "x" });
  });

  it.each([null, "x", [], { skills: "no" }, {}])("rejects a non-profile body %#", (raw) => {
    const r = validateProfileInput(raw);
    expect(r.ok).toBe(false);
  });

  it("rejects blank and over-long names with a field path", () => {
    expect(fieldsOf({ skills: [skill({ name: "   " })] })).toEqual({
      "skills.0.name": "Skill name is required.",
    });
    const long = "x".repeat(PROFILE_LIMITS.maxNameLength + 1);
    expect(fieldsOf({ skills: [skill({ name: long })] })["skills.0.name"]).toMatch(
      /100 characters/,
    );
  });

  it("rejects case-insensitive duplicate names", () => {
    const f = fieldsOf({ skills: [skill(), skill({ id: U2, name: " typescript " })] });
    expect(f["skills.1.name"]).toMatch(/already in your profile/);
  });

  it("rejects duplicate ids", () => {
    const f = fieldsOf({ skills: [skill(), skill({ name: "SQL" })] });
    expect(f["skills.1.id"]).toMatch(/duplicate/i);
  });

  it("rejects an unknown status rather than guessing one", () => {
    expect(fieldsOf({ skills: [skill({ status: "expert" })] })["skills.0.status"]).toBe(
      "Choose a valid status.",
    );
  });

  it("rejects demonstrated without evidence (missing evidence is not proof)", () => {
    expect(fieldsOf({ skills: [skill({ status: "demonstrated" })] })["skills.0.status"]).toMatch(
      /at least one evidence item/,
    );
  });

  it("rejects non-UUID ids for skills and evidence", () => {
    const f = fieldsOf({
      skills: [skill({ id: "a", evidence: [{ id: "e", text: "x" }] })],
    });
    expect(f["skills.0.id"]).toBeDefined();
    expect(f["skills.0.evidence.0.id"]).toBeDefined();
  });

  it("rejects blank or over-long evidence text", () => {
    expect(
      fieldsOf({ skills: [skill({ evidence: [{ id: E1, text: " " }] })] })[
        "skills.0.evidence.0.text"
      ],
    ).toBe("Evidence description is required.");
    const long = "x".repeat(PROFILE_LIMITS.maxEvidenceTextLength + 1);
    expect(
      fieldsOf({ skills: [skill({ evidence: [{ id: E1, text: long }] })] })[
        "skills.0.evidence.0.text"
      ],
    ).toMatch(/1000 characters/);
  });

  it.each([
    "javascript:alert(1)",
    "ftp://example.com",
    "not a url",
    "http:evil.com",
    "http:/evil.com",
    "https:\\\\x.com",
    `https://e.com/${"a".repeat(2000)}`,
  ])("rejects evidence URL %#", (url) => {
    const f = fieldsOf({ skills: [skill({ evidence: [{ id: E1, text: "x", url }] })] });
    expect(f["skills.0.evidence.0.url"]).toBeDefined();
  });

  it("rejects too many skills and too much evidence", () => {
    const many = Array.from({ length: PROFILE_LIMITS.maxSkills + 1 }, (_, i) =>
      skill({ id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`, name: `S${i}` }),
    );
    expect(fieldsOf({ skills: many }).skills).toMatch(/200/);

    const evidence = Array.from({ length: PROFILE_LIMITS.maxEvidencePerSkill + 1 }, (_, i) => ({
      id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
      text: "x",
    }));
    expect(fieldsOf({ skills: [skill({ evidence })] })["skills.0.evidence"]).toMatch(/50/);
  });

  it("ignores unexpected properties such as a client-supplied userId", () => {
    const r = validateProfileInput({ userId: "someone-else", skills: [skill({ userId: "x" })] });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value).not.toHaveProperty("userId");
      expect(r.value.skills[0]).not.toHaveProperty("userId");
    }
  });
});

// PROF-1: turn the server's field paths into messages a user can act on.
describe("describeProfileFieldErrors", () => {
  const profile = {
    skills: [
      {
        id: U1,
        name: "Python",
        status: "self-reported",
        evidence: [
          { id: E1, text: "API" },
          { id: E1, text: "Repo", url: "x" },
        ],
      },
      { id: U2, name: "SQL", status: "unknown", evidence: [] },
    ],
  } as unknown as Parameters<typeof describeProfileFieldErrors>[0];

  it("names the skill and the evidence item", () => {
    expect(
      describeProfileFieldErrors(profile, {
        "skills.0.evidence.1.url": "Link must start with http:// or https://.",
        "skills.1.name": "Skill name must be at most 100 characters.",
      }),
    ).toEqual([
      'Python, evidence 2 ("Repo"): Link must start with http:// or https://.',
      "SQL: Skill name must be at most 100 characters.",
    ]);
  });

  it("falls back to the raw message for paths it cannot map", () => {
    expect(
      describeProfileFieldErrors(profile, { skills: "Too many.", "skills.9.name": "Bad." }),
    ).toEqual(["Too many.", "Bad."]);
  });
});
