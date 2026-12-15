import { describe, expect, it } from "vitest";
import { isAnalysis, readJobChoices } from "./jobAnalysisResponse";
const id = "aaaaaaaa-0000-4000-8000-000000000001";
const valid = {
  targetJobId: id,
  generatedAt: "2026-12-13T12:00:00Z",
  items: [],
  counts: { demonstrated: 0, "self-reported": 0, "confirmed-gap": 0, unknown: 0 },
};
describe("analysis response readers", () => {
  it("accepts valid empty data and rejects inconsistent counts", () => {
    expect(isAnalysis(valid, id)).toBe(true);
    expect(isAnalysis({ ...valid, counts: { ...valid.counts, unknown: 1 } }, id)).toBe(false);
    expect(isAnalysis(valid, "other")).toBe(false);
    expect(isAnalysis({ ...valid, generatedAt: "bad" }, id)).toBe(false);
  });
  it.each([null, {}, [{ id }], [{ id, title: "" }], [{ id, title: "X", company: 2 }]])(
    "rejects bad choices %j",
    (raw) => {
      expect(readJobChoices(raw)).toBeNull();
    },
  );
  it("projects valid choices without trusting extra fields", () => {
    expect(readJobChoices([{ id, title: "X", company: "Example", injected: true }])).toEqual([
      { id, title: "X", company: "Example" },
    ]);
  });
  it("rejects malformed items and duplicate ids", () => {
    const item = {
      requirementId: "r",
      requirementName: "React",
      category: "unknown",
      importance: "required",
    };
    const data = { ...valid, items: [item], counts: { ...valid.counts, unknown: 1 } };
    expect(isAnalysis(data, id)).toBe(true);
    expect(isAnalysis({ ...data, items: [{ ...item, category: "gap" }] }, id)).toBe(false);
    expect(isAnalysis({ ...data, items: [{ ...item, importance: ["required"] }] }, id)).toBe(false);
    expect(isAnalysis({ ...data, items: [item, item] }, id)).toBe(false);
    expect(isAnalysis({ ...data, items: [{ ...item, clarification: 3 }] }, id)).toBe(false);
  });
});
