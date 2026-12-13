import { describe, expect, it } from "vitest";
import { safeNextPath } from "./safeRedirect";

describe("safeNextPath", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/gap-analysis")).toBe("/gap-analysis");
    expect(safeNextPath("/profile?x=1")).toBe("/profile?x=1");
  });

  it.each([undefined, 42, "", "https://evil.example", "//evil.example", "/\\evil.example", "profile", "/a\nb"])(
    "falls back for unsafe value %#",
    (raw) => {
      expect(safeNextPath(raw)).toBe("/profile");
    },
  );
});
