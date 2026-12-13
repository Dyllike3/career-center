import { describe, expect, it } from "vitest";
import {
  validateApplicationInput,
  validateApplicationPatch,
  applyApplicationPatch,
} from "./applications";
const id = "aaaaaaaa-0000-4000-8000-000000000001";
describe("application validation", () => {
  it("trims required fields, defaults to saved and ignores identity/timestamps", () => {
    expect(
      validateApplicationInput({
        company: " Example ",
        role: " Developer ",
        userId: "forged",
        id,
        updatedAt: "fake",
      }),
    ).toEqual({
      ok: true,
      value: { company: "Example", role: "Developer", stage: "saved" },
    });
  });
  it("rejects invalid stage, dates, lengths and types", () => {
    for (const raw of [
      null,
      {},
      { company: " ", role: "X" },
      { company: "C", role: "X", stage: "hired" },
      { company: "C", role: "X", appliedOn: "2026-02-30" },
      { company: "C", role: "X", notes: "n".repeat(4001) },
      { company: "C", role: "X", targetJobId: "bad" },
    ])
      expect(validateApplicationInput(raw).ok).toBe(false);
  });
  it("patch preserves omitted fields and explicitly clears optional data", () => {
    const old = {
      id,
      company: "Example",
      role: "Dev",
      stage: "applied" as const,
      notes: "Keep",
      appliedOn: "2026-12-13",
      targetJobId: id,
      updatedAt: "old",
    };
    const parsed = validateApplicationPatch({
      stage: "offer",
      notes: null,
      appliedOn: "",
      targetJobId: null,
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(applyApplicationPatch(old, parsed.value, "now")).toEqual({
      id,
      company: "Example",
      role: "Dev",
      stage: "offer",
      updatedAt: "now",
    });
    expect(validateApplicationPatch({ id }).ok).toBe(false);
  });
});
