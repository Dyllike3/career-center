import { describe, expect, it } from "vitest";
import type { GapAnalysisResult, Project } from "./contracts";
import { proposePortfolio, validatePortfolioSelection } from "./portfolio";
const id = "aaaaaaaa-0000-4000-8000-000000000001";
const gap: GapAnalysisResult = {
  targetJobId: id,
  generatedAt: "2026-12-13T12:00:00Z",
  counts: { demonstrated: 1, "self-reported": 1, "confirmed-gap": 1, unknown: 1 },
  items: ["unknown", "self-reported", "confirmed-gap", "demonstrated"].map(
    (category, i) =>
      ({
        requirementId: `aaaaaaaa-0000-4000-8000-00000000000${i + 1}`,
        requirementName: ["Docker", "React", "SQL", "TypeScript"][i],
        importance: "required",
        category,
      }) as GapAnalysisResult["items"][number],
  ),
};
const project: Project = { id, name: "Career demo", skillNames: [" sql "] };
describe("portfolio proposals", () => {
  it("preserves uncertainty, skips demonstrated and prefers improving a matching project", () => {
    const proposals = proposePortfolio(gap, [project]);
    expect(proposals).toHaveLength(3);
    expect(proposals.map((p) => p.kind)).toEqual([
      "add-evidence",
      "add-evidence",
      "improve-project",
    ]);
    expect(proposals[0].rationale).toMatch(/not a confirmed gap/i);
    expect(proposals[2].projectId).toBe(id);
    expect(proposals[2].skillNames).toEqual(["SQL"]);
    expect(proposals[2].estimatedHours).toBeGreaterThan(0);
    expect(proposePortfolio(gap, [])[2].kind).toBe("new-project");
  });
  it("validates explicit bounded selection without trusting IDs from the client", () => {
    expect(
      validatePortfolioSelection({ targetJobId: id, proposalIds: [id], userId: "forged" }).ok,
    ).toBe(true);
    for (const raw of [
      null,
      {},
      { targetJobId: id, proposalIds: [] },
      { targetJobId: id, proposalIds: ["bad"] },
      { targetJobId: id, proposalIds: [id, id] },
      { targetJobId: id, proposalIds: Array(51).fill(id) },
    ])
      expect(validatePortfolioSelection(raw).ok).toBe(false);
  });
});
