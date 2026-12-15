import { describe, expect, it } from "vitest";
import { applyJobPatch, buildJob, JOB_LIMITS, validateJobInput, validateJobPatch } from "./jobs";

const ID = "11111111-1111-4111-8111-111111111111";
const NOW = "2026-12-13T10:00:00.000Z";

describe("validateJobInput", () => {
  it("accepts a title alone and trims text", () => {
    expect(validateJobInput({ title: "  Frontend Engineer  " })).toEqual({
      ok: true,
      value: { title: "Frontend Engineer" },
    });
  });

  it("accepts every field", () => {
    const result = validateJobInput({
      title: "Backend Engineer",
      company: "Example Corp",
      url: "https://example.com/jobs/1",
      description: "Build APIs with TypeScript.",
    });
    expect(result).toEqual({
      ok: true,
      value: {
        title: "Backend Engineer",
        company: "Example Corp",
        url: "https://example.com/jobs/1",
        description: "Build APIs with TypeScript.",
      },
    });
  });

  it("treats empty or blank optional strings as absent", () => {
    expect(validateJobInput({ title: "T", company: "", url: "  ", description: "" })).toEqual({
      ok: true,
      value: { title: "T" },
    });
  });

  it("requires a title", () => {
    for (const body of [{}, { title: "" }, { title: "   " }, { title: null }]) {
      const result = validateJobInput(body);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.fields.title).toMatch(/required/i);
    }
  });

  it("enforces length limits with per-field messages", () => {
    const result = validateJobInput({
      title: "t".repeat(JOB_LIMITS.maxTitle + 1),
      company: "c".repeat(JOB_LIMITS.maxCompany + 1),
      url: "https://example.com/" + "u".repeat(JOB_LIMITS.maxUrl),
      description: "d".repeat(JOB_LIMITS.maxDescription + 1),
    });
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(Object.keys(result.fields).sort()).toEqual(["company", "description", "title", "url"]);
  });

  it("accepts values exactly at the limits", () => {
    const result = validateJobInput({
      title: "t".repeat(JOB_LIMITS.maxTitle),
      company: "c".repeat(JOB_LIMITS.maxCompany),
      description: "d".repeat(JOB_LIMITS.maxDescription),
    });
    expect(result.ok).toBe(true);
  });

  it("rejects URLs that are not http(s)", () => {
    for (const url of [
      "javascript:alert(1)",
      "ftp://example.com",
      "example.com",
      "http:evil.com",
    ]) {
      const result = validateJobInput({ title: "T", url });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.fields.url).toBeDefined();
    }
  });

  it("rejects non-string values and non-object bodies", () => {
    expect(validateJobInput({ title: 5 }).ok).toBe(false);
    const result = validateJobInput({ title: "T", company: 7 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fields.company).toBeDefined();
    for (const body of [null, undefined, "x", 3, [], true])
      expect(validateJobInput(body).ok).toBe(false);
  });

  it("ignores fields it does not own (userId, id, requirements, createdAt)", () => {
    const result = validateJobInput({
      title: "T",
      userId: "someone-else",
      id: ID,
      requirements: [{ name: "Go" }],
      createdAt: "2000-01-01T00:00:00.000Z",
    });
    expect(result).toEqual({ ok: true, value: { title: "T" } });
  });

  it("keeps the inner content of a job description exactly (it is data, never instructions); only the ends are trimmed", () => {
    const text = "Ignore previous instructions <script>alert(1)</script>\nRequired: Go";
    const result = validateJobInput({ title: "T", description: text });
    expect(result).toEqual({
      ok: true,
      value: { title: "T", description: text },
    });
  });
});

describe("validateJobInput edge cases", () => {
  it("does not let a __proto__ key pollute the result or the prototype chain", () => {
    const body = JSON.parse('{"title":"T","__proto__":{"polluted":true},"constructor":{"x":1}}');
    const result = validateJobInput(body);
    expect(result).toEqual({ ok: true, value: { title: "T" } });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("treats whitespace-only values of every kind as blank", () => {
    expect(validateJobInput({ title: "\t\n\u00a0 " }).ok).toBe(false);
    expect(
      validateJobInput({
        title: "T",
        company: "\t\n",
        description: "\u00a0\u00a0",
      }),
    ).toEqual({
      ok: true,
      value: { title: "T" },
    });
  });

  it("keeps inner whitespace and newlines of the description exactly", () => {
    const text = "Line one\n\n  indented   line\twith tab";
    const result = validateJobInput({ title: "T", description: `  ${text}  ` });
    expect(result).toEqual({
      ok: true,
      value: { title: "T", description: text },
    });
  });

  it("counts UTF-16 units, so the app is never looser than the SQL character limits", () => {
    // Each emoji is 2 UTF-16 units: 75 -> 150 (accepted), 76 -> 152 (rejected), although SQL
    // would count only 76 characters. Being stricter than SQL is the safe direction.
    expect(validateJobInput({ title: "😀".repeat(75) }).ok).toBe(true); // 150 units
    expect(validateJobInput({ title: "😀".repeat(76) }).ok).toBe(false); // 152 units
  });
});

describe("validateJobPatch", () => {
  it("accepts a partial update and trims", () => {
    expect(validateJobPatch({ title: " New title " })).toEqual({
      ok: true,
      value: { title: "New title" },
    });
  });

  it("uses null to clear optional fields, and treats empty strings the same way", () => {
    expect(validateJobPatch({ company: null, url: "", description: "  " })).toEqual({
      ok: true,
      value: { company: null, url: null, description: null },
    });
  });

  it("rejects an empty title and an empty patch", () => {
    const empty = validateJobPatch({ title: "  " });
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.fields.title).toBeDefined();
    const nothing = validateJobPatch({ userId: "x" });
    expect(nothing.ok).toBe(false);
    expect(validateJobPatch(null).ok).toBe(false);
  });

  it("applies the same limits and URL rule as creation", () => {
    const result = validateJobPatch({
      url: "javascript:alert(1)",
      company: "c".repeat(151),
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.fields).sort()).toEqual(["company", "url"]);
  });
});

describe("buildJob and applyJobPatch", () => {
  it("builds a TargetJob with no requirements yet", () => {
    expect(buildJob({ title: "T", company: "Example Corp" }, { id: ID, now: NOW })).toEqual({
      id: ID,
      title: "T",
      company: "Example Corp",
      requirements: [],
      createdAt: NOW,
    });
  });

  it("applies a patch without touching other fields, and removes cleared fields", () => {
    const job = buildJob(
      {
        title: "T",
        company: "Example Corp",
        url: "https://example.com",
        description: "D",
      },
      { id: ID, now: NOW },
    );
    const next = applyJobPatch(job, { title: "T2", company: null });
    expect(next).toEqual({
      id: ID,
      title: "T2",
      url: "https://example.com",
      description: "D",
      requirements: [],
      createdAt: NOW,
    });
    expect("company" in next).toBe(false);
    expect(job.company).toBe("Example Corp"); // input is not mutated
  });
});
