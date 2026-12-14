// @vitest-environment node
// AUTH-1 (live QA 2026-12-14): a failed signup only said "Could not sign up
// with those details." These tests specify actionable messages for problems
// that do not depend on whether an account exists, and an identical answer for
// an already-registered address (no account enumeration).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookiesMock } from "@/test/cookies";

vi.mock("next/headers", () => cookiesMock);

const signUp = vi.fn();
const signInWithPassword = vi.fn();
vi.mock("@/server/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { signUp, signInWithPassword } }),
}));

import { POST as login } from "./login/route";

function post(body: unknown) {
  return login(
    new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

const signup = (email = "new.person@example.org") =>
  post({ email, password: "a-long-test-passphrase", mode: "signup" });

function failWith(code: string) {
  signUp.mockResolvedValueOnce({
    data: { user: null, session: null },
    error: Object.assign(new Error(`provider detail for ${code}`), { code, status: 400 }),
  });
}

describe("signup error messages (AUTH-1)", () => {
  beforeEach(() => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "supabase");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    signUp.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("names a weak password on the password field", async () => {
    failWith("weak_password");
    const res = await signup();
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe("validation_failed");
    expect(json.error.fields.password).toMatch(/too weak or too common/);
  });

  it("names an unusable email address on the email field", async () => {
    failWith("email_address_invalid");
    const res = await signup();
    expect(res.status).toBe(400);
    expect((await res.json()).error.fields.email).toMatch(/cannot be used/);
  });

  it.each(["over_email_send_rate_limit", "over_request_rate_limit"])(
    "asks the user to wait when the provider rate-limits (%s)",
    async (code) => {
      failWith(code);
      const res = await signup();
      expect(res.status).toBe(429);
      expect((await res.json()).error.message).toMatch(/wait a few minutes/i);
    },
  );

  it("says the confirmation email could not be sent", async () => {
    failWith("email_address_not_authorized");
    const res = await signup();
    expect(res.status).toBe(503);
    expect((await res.json()).error.message).toMatch(/could not send a confirmation email/i);
  });

  it.each(["signup_disabled", "email_provider_disabled"])(
    "says new accounts are unavailable (%s)",
    async (code) => {
      failWith(code);
      const res = await signup();
      expect(res.status).toBe(503);
      expect((await res.json()).error.message).toMatch(/cannot be created right now/i);
    },
  );

  it.each(["user_already_exists", "email_exists"])(
    "answers an already-registered address exactly like a new signup (%s)",
    async (code) => {
      signUp.mockResolvedValueOnce({
        data: { user: { id: "u-new", email: "new.person@example.org" }, session: null },
        error: null,
      });
      const fresh = await signup();
      failWith(code);
      const existing = await signup("taken@example.org");
      expect(existing.status).toBe(fresh.status);
      // Same body too, not only the same status (security review S1).
      const freshBody = await fresh.json();
      expect(freshBody).toEqual({ data: { user: null, needsConfirmation: true } });
      expect(await existing.json()).toEqual(freshBody);
    },
  );

  it("never shows the provider's own error text, and keeps a generic message for unknown codes", async () => {
    failWith("something_new");
    const res = await signup();
    const json = await res.json();
    expect(json.error.message).toBe("Could not sign up with those details.");
    expect(JSON.stringify(json)).not.toContain("provider detail");
  });

  it("logs only the error code, never the email address", async () => {
    const errorLog = vi.spyOn(console, "warn");
    failWith("weak_password");
    await signup("private.person@example.org");
    const logged = JSON.stringify(errorLog.mock.calls);
    expect(logged).toContain("weak_password");
    expect(logged).not.toContain("private.person");
  });

  it("keeps one message for any failed sign-in (no account enumeration)", async () => {
    signInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: Object.assign(new Error("Invalid login credentials"), { code: "invalid_credentials" }),
    });
    const res = await post({
      email: "a@example.org",
      password: "a-long-test-passphrase",
      mode: "signin",
    });
    expect(res.status).toBe(401);
    expect((await res.json()).error.message).toBe("Email or password is incorrect.");
  });
});
