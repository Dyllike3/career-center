import { cookies } from "next/headers";
import { DEV_SESSION_COOKIE, devUserFromEmail } from "@/server/auth";
import { validateCredentials } from "@/server/auth/credentials";
import { GENERIC_SIGNUP_FAILURE, signupFailure } from "@/server/auth/signupErrors";
import { resolveBackend } from "@/server/config";
import { fail, ok, readJson, withErrors } from "@/server/http";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const POST = withErrors(async (request) => {
  const body = await readJson(request, 4 * 1024);
  if (!body.ok) return fail(400, "validation_failed", body.error);
  const creds = validateCredentials(body.value);
  if (!creds.ok) return fail(400, "validation_failed", creds.error, creds.fields);
  const { email, password, mode } = creds.value;

  if (resolveBackend() === "memory") {
    // Development sign-in: no real accounts, any valid password is accepted.
    (await cookies()).set(DEV_SESSION_COOKIE, email, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
    });
    return ok({ user: devUserFromEmail(email), needsConfirmation: false });
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } =
    mode === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
  if (mode === "signup" && error) {
    // Log the provider's code only: never the email address or its message text.
    console.warn("signup failed:", typeof error.code === "string" ? error.code : "unknown");
    const failure = signupFailure(error.code);
    if (failure.kind === "pretend-confirmation") {
      // Same answer as a new signup, so the form cannot reveal registered addresses.
      return ok({ user: null, needsConfirmation: true });
    }
    if (failure.kind === "field") {
      return fail(400, "validation_failed", "Check the highlighted fields.", {
        [failure.field]: failure.message,
      });
    }
    return fail(failure.status, "unauthorized", failure.message);
  }
  if (error || !data.user) {
    // One message for unknown email and wrong password (no account enumeration).
    const message = mode === "signup" ? GENERIC_SIGNUP_FAILURE : "Email or password is incorrect.";
    return fail(401, "unauthorized", message);
  }
  // Until the email is confirmed, answer exactly as for an already-registered
  // address, so the body never reveals which one it was (review S1).
  if (!data.session) return ok({ user: null, needsConfirmation: true });
  return ok({
    user: { id: data.user.id, email: data.user.email ?? null },
    needsConfirmation: false,
  });
});
