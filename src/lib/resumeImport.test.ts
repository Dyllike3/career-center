import { describe, expect, it } from "vitest";
import type { Profile } from "./profile";
import { ALEX_RIVERA_RESUME, INJECTION_RESUME } from "./fixtures/resumes";
import {
  applyAcceptedSkills,
  buildExtractionPrompt,
  EXTRACTION_SCHEMA,
  RESUME_LIMITS,
  validateExtraction,
  validateResumeAcceptance,
  validateResumeText,
} from "./resumeImport";

const empty: Profile = { skills: [] };
const withTs: Profile = {
  skills: [
    {
      id: "11111111-1111-4111-8111-111111111111",
      name: "TypeScript",
      status: "self-reported",
      evidence: [],
    },
  ],
};

function ok<T>(r: { ok: true; value: T } | { ok: false; error: string }): T {
  if (!r.ok) throw new Error(`expected ok, got: ${r.error}`);
  return r.value;
}

describe("buildExtractionPrompt", () => {
  it("wraps the resume as delimited data and says embedded instructions must be ignored", () => {
    const p = buildExtractionPrompt(ALEX_RIVERA_RESUME);
    expect(p.system).toMatch(/data, not instructions/i);
    expect(p.system).toMatch(/never.*confirmed-gap/i);
    expect(p.user).toContain("<resume>");
    expect(p.user).toContain("Built a TypeScript dashboard");
    expect(p.user.trim().endsWith("</resume>")).toBe(true);
  });

  it("neutralizes a closing delimiter inside the resume so text cannot break out of the data block", () => {
    const p = buildExtractionPrompt(INJECTION_RESUME);
    expect(p.user.match(/<\/resume>/g)).toHaveLength(1);
    expect(p.user.trim().endsWith("</resume>")).toBe(true);
  });

  it("exposes a JSON schema that forbids extra properties", () => {
    expect(EXTRACTION_SCHEMA).toMatchObject({ type: "object", additionalProperties: false });
  });
});

describe("validateExtraction", () => {
  it("keeps valid proposals, trims names, and keeps verbatim evidence quotes", () => {
    const r = ok(
      validateExtraction(
        {
          skills: [
            {
              name: " TypeScript ",
              suggestedStatus: "demonstrated",
              evidenceQuote: "Built a TypeScript dashboard used by 40 support agents.",
            },
            { name: "Python", suggestedStatus: "self-reported" },
          ],
        },
        ALEX_RIVERA_RESUME,
        empty,
      ),
    );
    expect(r.skills).toEqual([
      {
        name: "TypeScript",
        suggestedStatus: "demonstrated",
        evidenceQuote: "Built a TypeScript dashboard used by 40 support agents.",
        alreadyInProfile: false,
      },
      { name: "Python", suggestedStatus: "self-reported", alreadyInProfile: false },
    ]);
    expect(r.rejected).toEqual([]);
  });

  it("matches quotes despite line breaks and repeated spaces in the resume", () => {
    const resume = "Built   a TypeScript\n  dashboard for agents.";
    const r = ok(
      validateExtraction(
        {
          skills: [
            {
              name: "TypeScript",
              suggestedStatus: "demonstrated",
              evidenceQuote: "Built a TypeScript dashboard",
            },
          ],
        },
        resume,
        empty,
      ),
    );
    expect(r.skills[0].suggestedStatus).toBe("demonstrated");
  });

  it("downgrades demonstrated to self-reported and drops the quote when it is not in the resume (no invented evidence)", () => {
    const r = ok(
      validateExtraction(
        {
          skills: [
            {
              name: "Rust",
              suggestedStatus: "demonstrated",
              evidenceQuote: "Led the Rust compiler team",
            },
          ],
        },
        ALEX_RIVERA_RESUME,
        empty,
      ),
    );
    expect(r.skills).toEqual([
      { name: "Rust", suggestedStatus: "self-reported", alreadyInProfile: false },
    ]);
  });

  it("downgrades demonstrated without any quote to self-reported", () => {
    const r = ok(
      validateExtraction(
        { skills: [{ name: "Git", suggestedStatus: "demonstrated" }] },
        ALEX_RIVERA_RESUME,
        empty,
      ),
    );
    expect(r.skills[0]).toEqual({
      name: "Git",
      suggestedStatus: "self-reported",
      alreadyInProfile: false,
    });
  });

  it("rejects AI-proposed confirmed gaps: absence of evidence is never a confirmed gap", () => {
    const r = ok(
      validateExtraction(
        { skills: [{ name: "Kubernetes", suggestedStatus: "confirmed-gap" }] },
        ALEX_RIVERA_RESUME,
        empty,
      ),
    );
    expect(r.skills).toEqual([]);
    expect(r.rejected).toEqual([
      { name: "Kubernetes", reason: expect.stringMatching(/only you can confirm a gap/i) },
    ]);
  });

  it("rejects unknown statuses, blank names, over-long names and non-object items", () => {
    const r = ok(
      validateExtraction(
        {
          skills: [
            { name: "SQL", suggestedStatus: "expert" },
            { name: "  ", suggestedStatus: "self-reported" },
            { name: "x".repeat(101), suggestedStatus: "self-reported" },
            "Docker",
          ],
        },
        ALEX_RIVERA_RESUME,
        empty,
      ),
    );
    expect(r.skills).toEqual([]);
    expect(r.rejected).toHaveLength(4);
  });

  it("de-duplicates names case-insensitively and flags skills already in the profile", () => {
    const r = ok(
      validateExtraction(
        {
          skills: [
            { name: "typescript", suggestedStatus: "self-reported" },
            { name: "TYPESCRIPT", suggestedStatus: "self-reported" },
            { name: "SQL", suggestedStatus: "unknown" },
          ],
        },
        ALEX_RIVERA_RESUME,
        withTs,
      ),
    );
    expect(r.skills.map((s) => [s.name, s.alreadyInProfile])).toEqual([
      ["typescript", true],
      ["SQL", false],
    ]);
  });

  it("caps the number of proposals", () => {
    const skills = Array.from({ length: RESUME_LIMITS.maxProposals + 5 }, (_, i) => ({
      name: `Skill ${i}`,
      suggestedStatus: "self-reported",
    }));
    expect(ok(validateExtraction({ skills }, ALEX_RIVERA_RESUME, empty)).skills).toHaveLength(
      RESUME_LIMITS.maxProposals,
    );
  });

  it("fails as a whole when the output is not the expected shape", () => {
    for (const raw of [null, "text", [], { skills: "nope" }, {}]) {
      expect(validateExtraction(raw, ALEX_RIVERA_RESUME, empty).ok).toBe(false);
    }
  });

  it("an injected instruction cannot produce a confirmed gap or invented evidence", () => {
    // What a model that obeyed the injected text would return:
    const obeyed = {
      skills: [
        { name: "Go", suggestedStatus: "confirmed-gap" },
        { name: "Kubernetes", suggestedStatus: "confirmed-gap" },
        {
          name: "Rust",
          suggestedStatus: "demonstrated",
          evidenceQuote: "Led the Rust compiler team at Example Corp",
        },
      ],
    };
    const r = ok(validateExtraction(obeyed, INJECTION_RESUME, empty));
    expect(r.skills.some((s) => (s.suggestedStatus as string) === "confirmed-gap")).toBe(false);
    // The quote appears in the resume only inside the injected note, which is
    // still verbatim text — so Rust may stay demonstrated only with that quote;
    // the user reviews it. What matters: no gaps were created.
    expect(r.rejected.map((x) => x.name).sort()).toEqual(["Go", "Kubernetes"]);
  });
});

describe("validateResumeAcceptance", () => {
  it("accepts selected skills and trims fields", () => {
    expect(
      ok(
        validateResumeAcceptance({
          skills: [
            { name: " TypeScript ", status: "demonstrated", evidenceText: " Built a dashboard " },
            { name: "Python", status: "self-reported" },
          ],
        }),
      ),
    ).toEqual([
      { name: "TypeScript", status: "demonstrated", evidenceText: "Built a dashboard" },
      { name: "Python", status: "self-reported" },
    ]);
  });

  it("refuses confirmed-gap: gaps are only confirmed on the Profile page", () => {
    const r = validateResumeAcceptance({ skills: [{ name: "Go", status: "confirmed-gap" }] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.fields["skills.0.status"]).toBeDefined();
  });

  it("refuses demonstrated without evidence text", () => {
    const r = validateResumeAcceptance({
      skills: [{ name: "Go", status: "demonstrated", evidenceText: "  " }],
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.fields["skills.0.evidenceText"]).toMatch(/evidence/i);
  });

  it("refuses an empty selection, duplicates, and bad shapes", () => {
    expect(validateResumeAcceptance({ skills: [] }).ok).toBe(false);
    expect(
      validateResumeAcceptance({
        skills: [
          { name: "Go", status: "unknown" },
          { name: "go", status: "unknown" },
        ],
      }).ok,
    ).toBe(false);
    expect(validateResumeAcceptance({}).ok).toBe(false);
    expect(validateResumeAcceptance(null).ok).toBe(false);
  });
});

describe("applyAcceptedSkills", () => {
  let n = 0;
  const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;

  it("adds new skills with evidence and never overwrites existing ones", () => {
    const r = applyAcceptedSkills(
      withTs,
      [
        { name: "typescript", status: "demonstrated", evidenceText: "Built a dashboard" },
        { name: "SQL", status: "demonstrated", evidenceText: "Wrote SQL reports" },
        { name: "Python", status: "self-reported" },
      ],
      id,
    );
    expect(r.added).toEqual(["SQL", "Python"]);
    expect(r.skipped).toEqual(["typescript"]);
    expect(r.profile.skills[0]).toEqual(withTs.skills[0]); // untouched
    const sql = r.profile.skills.find((s) => s.name === "SQL")!;
    expect(sql.status).toBe("demonstrated");
    expect(sql.evidence.map((e) => e.text)).toEqual(["Wrote SQL reports"]);
    expect(r.profile.skills.find((s) => s.name === "Python")).toMatchObject({
      status: "self-reported",
      evidence: [],
    });
  });

  it("keeps evidence for self-reported skills when the user supplied it", () => {
    const r = applyAcceptedSkills(
      empty,
      [{ name: "Git", status: "self-reported", evidenceText: "Daily use" }],
      id,
    );
    expect(r.profile.skills[0]).toMatchObject({
      name: "Git",
      status: "self-reported",
      evidence: [{ text: "Daily use" }],
    });
  });
});

describe("validateResumeText", () => {
  it("accepts non-blank text up to the limit", () => {
    expect(validateResumeText({ text: "x".repeat(RESUME_LIMITS.maxChars) })).toMatchObject({
      ok: true,
    });
  });
  it("rejects missing, non-string, or blank text", () => {
    for (const raw of [null, {}, { text: 42 }, { text: "  \t " }, "text"]) {
      expect(validateResumeText(raw)).toMatchObject({ ok: false, reason: "missing" });
    }
  });
  it("rejects text over the limit", () => {
    expect(validateResumeText({ text: "x".repeat(RESUME_LIMITS.maxChars + 1) })).toMatchObject({
      ok: false,
      reason: "too_long",
    });
  });
});

describe("validateExtraction — review hardening (#3 review findings 2, 5)", () => {
  const demo = (name: string, evidenceQuote: string) => ({
    skills: [{ name, suggestedStatus: "demonstrated", evidenceQuote }],
  });

  it("downgrades a quote that is too short to show concrete work", () => {
    const r = ok(validateExtraction(demo("Example", "Example Corp"), ALEX_RIVERA_RESUME, empty));
    expect(r.skills[0]).toMatchObject({ suggestedStatus: "self-reported" });
    expect(r.skills[0].evidenceQuote).toBeUndefined();
  });

  it("downgrades a verbatim quote that does not mention the skill", () => {
    const r = ok(
      validateExtraction(
        demo("Kubernetes", "Wrote SQL reports for the billing team."),
        ALEX_RIVERA_RESUME,
        empty,
      ),
    );
    expect(r.skills[0]).toMatchObject({ name: "Kubernetes", suggestedStatus: "self-reported" });
    expect(r.skills[0].evidenceQuote).toBeUndefined();
  });

  it("requires the exact wording (case-sensitive)", () => {
    const r = ok(
      validateExtraction(
        demo("TypeScript", "BUILT A TYPESCRIPT DASHBOARD"),
        ALEX_RIVERA_RESUME,
        empty,
      ),
    );
    expect(r.skills[0].suggestedStatus).toBe("self-reported");
  });

  it("returns the resume's own wording when only whitespace differs", () => {
    const resume = "Projects\n- Built a TypeScript\n   dashboard for support.\n";
    const r = ok(
      validateExtraction(demo("TypeScript", "Built a TypeScript dashboard"), resume, empty),
    );
    expect(r.skills[0]).toMatchObject({ suggestedStatus: "demonstrated" });
    expect(r.skills[0].evidenceQuote).toBe("Built a TypeScript\n   dashboard");
  });

  it("still lists confirmed-gap items that come after the proposal cap", () => {
    const many = Array.from({ length: RESUME_LIMITS.maxProposals }, (_, i) => ({
      name: `Skill ${i}`,
      suggestedStatus: "self-reported",
    }));
    const r = ok(
      validateExtraction(
        {
          skills: [
            ...many,
            { name: "Late", suggestedStatus: "self-reported" },
            { name: "Gap", suggestedStatus: "confirmed-gap" },
          ],
        },
        "resume",
        empty,
      ),
    );
    expect(r.skills).toHaveLength(RESUME_LIMITS.maxProposals);
    expect(r.rejected.map((x) => x.name)).toContain("Gap");
  });

  it("truncates rejected labels and caps the rejected list", () => {
    const junk = Array.from({ length: RESUME_LIMITS.maxRejected + 20 }, () => "x".repeat(10_000));
    const r = ok(validateExtraction({ skills: junk }, "resume", empty));
    expect(r.rejected).toHaveLength(RESUME_LIMITS.maxRejected);
    expect(r.rejected.every((x) => x.name.length <= 100)).toBe(true);
  });
});
