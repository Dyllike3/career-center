import { describe, expect, it } from "vitest";
import { postLoginPath, safeNextPath } from "./safeRedirect";

describe("safeNextPath", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/gap-analysis")).toBe("/gap-analysis");
    expect(safeNextPath("/profile?x=1")).toBe("/profile?x=1");
  });

  it.each([
    undefined,
    42,
    "",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "profile",
    "/a\nb",
  ])("falls back for unsafe value %#", (raw) => {
    expect(safeNextPath(raw)).toBe("/profile");
  });
});

describe("postLoginPath (issue 19: where a successful sign-in lands)", () => {
  it("defaults to /profile", () => {
    expect(postLoginPath(undefined)).toBe("/profile");
  });

  it("keeps protected-page return destinations, with their query", () => {
    expect(postLoginPath("/jobs")).toBe("/jobs");
    expect(postLoginPath("/gap-analysis?job=j1")).toBe("/gap-analysis?job=j1");
    expect(postLoginPath("/profile")).toBe("/profile");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "/a\nb",
  ])("keeps open-redirect protection for %j", (raw) => {
    expect(postLoginPath(raw)).toBe("/profile");
  });

  it.each([
    "/login",
    "/login?next=%2Fjobs",
    "/signup",
    "/signup#x",
    "/auth/confirm?token_hash=x",
    "/api/profile",
    "/LOGIN",
  ])("never sends a signed-in user back to an auth page or API (%j), which would loop", (raw) => {
    expect(postLoginPath(raw)).toBe("/profile");
  });
});
