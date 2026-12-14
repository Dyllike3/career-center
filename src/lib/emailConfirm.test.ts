import { describe, expect, it } from "vitest";
import { CONFIRM_TYPES, parseConfirmParams } from "./emailConfirm";

const params = (q: Record<string, string>) => new URLSearchParams(q);
const HASH = "pkce_0123456789abcdef0123456789abcdef0123456789abcdef01234567";

describe("parseConfirmParams", () => {
  it("accepts a token hash, an email confirmation type and a safe next path", () => {
    expect(
      parseConfirmParams(params({ token_hash: HASH, type: "email", next: "/interview" })),
    ).toEqual({
      ok: true,
      value: { tokenHash: HASH, type: "email", next: "/interview" },
    });
    expect(parseConfirmParams(params({ token_hash: HASH, type: "signup" }))).toEqual({
      ok: true,
      value: { tokenHash: HASH, type: "signup", next: "/profile" },
    });
  });

  it("only confirms sign-up emails (no recovery, invite, magic link or email change flows exist yet)", () => {
    expect([...CONFIRM_TYPES].sort()).toEqual(["email", "signup"]);
    for (const type of ["recovery", "invite", "magiclink", "email_change", "", "EMAIL"]) {
      expect(parseConfirmParams(params({ token_hash: HASH, type })).ok).toBe(false);
    }
  });

  it("rejects a missing, oversized or malformed token hash", () => {
    expect(parseConfirmParams(params({ type: "email" })).ok).toBe(false);
    expect(parseConfirmParams(params({ token_hash: "", type: "email" })).ok).toBe(false);
    expect(parseConfirmParams(params({ token_hash: "a".repeat(513), type: "email" })).ok).toBe(
      false,
    );
    expect(parseConfirmParams(params({ token_hash: "abc def", type: "email" })).ok).toBe(false);
    expect(parseConfirmParams(params({ token_hash: "abc<script>", type: "email" })).ok).toBe(false);
  });

  it("never returns an off-site next path (open redirect)", () => {
    for (const next of ["//evil.example", "https://evil.example", "/\\evil.example", "profile"]) {
      const r = parseConfirmParams(params({ token_hash: HASH, type: "email", next }));
      expect(r).toMatchObject({ ok: true, value: { next: "/profile" } });
    }
  });
});
