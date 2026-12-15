import { describe, expect, it } from "vitest";
import { buildPlan, validatePlanInput, validateItemUpdate, isActionPlan } from "./planner";
const id = "aaaaaaaa-0000-4000-8000-000000000001";
const input = { recommendationIds: [id], hoursPerWeek: 4, weeks: 3, startDate: "2026-12-14" };
const rec = {
  id,
  kind: "new-project" as const,
  title: "Practice SQL",
  rationale: "Confirmed gap",
  skillNames: ["SQL"],
  estimatedHours: 10,
};
describe("time-budgeted planner", () => {
  it("splits effort across weeks without exceeding capacity or dropping hours", () => {
    let next = 0;
    const plan = buildPlan(input, [rec], {
      id,
      now: "2026-12-13T00:00:00Z",
      newId: () => String(++next),
    });
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.value.items.map((i) => i.estimatedHours)).toEqual([4, 4, 2]);
    expect(plan.value.items.map((i) => i.dueDate)).toEqual([
      "2026-12-20",
      "2026-12-27",
      "2027-01-03",
    ]);
    expect(plan.value.items.every((i) => i.recommendationId === id && i.status === "todo")).toBe(
      true,
    );
  });
  it("rejects infeasible plans and invalid/missing estimates", () => {
    expect(buildPlan({ ...input, weeks: 2 }, [rec], { id, now: "x", newId: () => id }).ok).toBe(
      false,
    );
    for (const hours of [undefined, 0, -1, NaN, Infinity, 201])
      expect(
        buildPlan(input, [{ ...rec, estimatedHours: hours }], { id, now: "x", newId: () => id }).ok,
      ).toBe(false);
  });
  it("validates real dates, bounded integer budgets and unique references", () => {
    expect(validatePlanInput(input).ok).toBe(true);
    for (const raw of [
      null,
      {},
      { ...input, startDate: "2026-02-30" },
      { ...input, hoursPerWeek: 0 },
      { ...input, hoursPerWeek: 1.5 },
      { ...input, weeks: 53 },
      { ...input, recommendationIds: [id, id] },
      { ...input, targetJobId: "bad" },
    ])
      expect(validatePlanInput(raw).ok).toBe(false);
    expect(validateItemUpdate({ itemId: id, status: "done" }).ok).toBe(true);
    expect(validateItemUpdate({ itemId: id, status: "finished" }).ok).toBe(false);
  });
});

it("preserves fractional effort and reads the full accepted scheduling horizon", () => {
  const fractional = buildPlan(input, [{ ...rec, estimatedHours: 0.07 }], {
    id,
    now: "2026-12-13T00:00:00Z",
    newId: () => id,
  });
  expect(fractional.ok && fractional.value.items[0].estimatedHours).toBe(0.07);
  const late = buildPlan({ ...input, startDate: "2200-12-31" }, [rec], {
    id,
    now: "2026-12-13T00:00:00Z",
    newId: () => id,
  });
  expect(late.ok && isActionPlan(late.value)).toBe(true);
  expect(validatePlanInput({ ...input, startDate: "2201-01-01" }).ok).toBe(false);
});
