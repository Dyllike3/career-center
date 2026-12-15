import { describe, expect, it } from "vitest";
import {
  buildRequirementsPrompt,
  validateRequirementAcceptance,
  validateRequirementExtraction,
  applyAcceptedRequirements,
} from "./jobRequirements";
import { analyzeJobGaps } from "./jobGapAnalysis";
import type { Profile } from "./profile";

const description =
  "Experience with React. 1+ year of experience with TypeScript. React Native and machine learning are preferred. JavaScript is required.";
const candidates = [
  { name: "React", importance: "required", sourceQuote: "Experience with React." },
  {
    name: "TypeScript",
    importance: "required",
    sourceQuote: "1+ year of experience with TypeScript.",
  },
  {
    name: "React Native",
    importance: "preferred",
    sourceQuote: "React Native and machine learning are preferred.",
  },
  {
    name: "machine learning",
    importance: "preferred",
    sourceQuote: "React Native and machine learning are preferred.",
  },
];

describe("QA-1 concise skill names without fuzzy matching", () => {
  it("instructs one concise individually grounded name and keeps experience qualifications in quotes", () => {
    const { system } = buildRequirementsPrompt({ title: "Developer", description });
    expect(system).toMatch(/concise/i);
    expect(system).toContain('"Experience with React"');
    expect(system).toContain('"1+ year of experience with TypeScript"');
    expect(system).toMatch(/multiword/i);
    expect(system).toMatch(/qualifications.*sourceQuote/i);
  });
  it.each([
    "Experience with React",
    "1+ year of experience with TypeScript",
    "Proficiency in React",
  ])("requires explicit correction of wrapper: %s", (name) => {
    const r = validateRequirementAcceptance(
      { requirements: [{ name, importance: "required" }] },
      description,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.fields["requirements.0.name"]).toMatch(/concise skill name/i);
  });
  it("keeps phrase proposals unchanged for explicit review, never silently rewrites them", () => {
    const r = validateRequirementExtraction(
      {
        requirements: [
          {
            name: "Experience with React",
            importance: "required",
            sourceQuote: "Experience with React.",
          },
        ],
      },
      description,
      [],
    );
    expect(r.ok && r.value.requirements[0]).toMatchObject({
      name: "Experience with React",
      sourceQuote: "Experience with React.",
      alreadySaved: false,
    });
  });
  it("grounds corrected React/TypeScript, preserves original qualification quotes and uses exact profile matches", () => {
    const proposals = validateRequirementExtraction({ requirements: candidates }, description, []);
    expect(proposals.ok && proposals.value.requirements).toHaveLength(4);
    const accepted = validateRequirementAcceptance({ requirements: candidates }, description);
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    let id = 0;
    const applied = applyAcceptedRequirements([], accepted.value, () => `r${++id}`);
    expect(applied.added[1].sourceQuote).toBe("1+ year of experience with TypeScript.");
    const profile: Profile = {
      skills: ["React", "TypeScript"].map((name, i) => ({
        id: `s${i}`,
        name,
        status: "demonstrated",
        evidence: [{ id: `e${i}`, text: `Built a fictional ${name} project.` }],
      })),
    };
    const result = analyzeJobGaps(
      { id: "job", title: "Developer", createdAt: "now", requirements: applied.requirements },
      profile,
      "now",
    );
    const categories = Object.fromEntries(result.items.map((x) => [x.requirementName, x.category]));
    expect(categories).toEqual({
      React: "demonstrated",
      TypeScript: "demonstrated",
      "React Native": "unknown",
      "machine learning": "unknown",
    });
    expect(result.counts["confirmed-gap"]).toBe(0);
  });
  it("rejects absent skills and false partial mentions (Java/JavaScript, Script/TypeScript, R/React)", () => {
    const r = validateRequirementExtraction(
      {
        requirements: ["Java", "Script", "R", "Kubernetes"].map((name) => ({
          name,
          importance: "required",
        })),
      },
      description,
      [],
    );
    expect(r.ok && r.value.requirements).toEqual([]);
    expect(r.ok && r.value.rejected).toHaveLength(4);
  });
});

// Corrected proposals are a separate explicit human action, grounded again after edits.
import { validateRequirementCorrection } from "./jobRequirements";
describe("QA-1 corrected name and quote validation", () => {
  it.each(["Java", "Script", "R", "Kubernetes"])(
    "rejects invented/partial correction %s",
    (name) => {
      expect(
        validateRequirementCorrection(
          { name, importance: "required", sourceQuote: description },
          description,
        ).ok,
      ).toBe(false);
    },
  );
  it("preserves actual multiword skills without a word-count heuristic", () => {
    for (const name of [
      "React Native",
      "machine learning",
      "project management",
      "knowledge management",
      "experience design",
    ]) {
      const source = `Required: ${name}.`;
      expect(
        validateRequirementCorrection(
          { name, importance: "required", sourceQuote: source },
          source,
        ),
      ).toEqual({ ok: true, value: { name, importance: "required", sourceQuote: source } });
    }
  });
  it("rejects absent/nonverbatim quotes, and source quotes that do not mention the corrected name", () => {
    for (const sourceQuote of [
      undefined,
      "EXPERIENCE WITH REACT.",
      "1+ year of experience with TypeScript.",
    ]) {
      expect(
        validateRequirementCorrection(
          { name: "React", importance: "required", sourceQuote },
          description,
        ).ok,
      ).toBe(false);
    }
  });
});
