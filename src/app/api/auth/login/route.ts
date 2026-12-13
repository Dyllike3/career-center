import { cookies } from "next/headers";
import { DEV_SESSION_COOKIE, devUserFromEmail } from "@/server/auth";
import { validateCredentials } from "@/server/auth/credentials";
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
  if (error || !data.user) {
    // One message for unknown email and wrong password (no account enumeration).
    const message = mode === "signup" ? "Could not sign up with those details." : "Email or password is incorrect.";
    return fail(401, "unauthorized", message);
  }
  return ok({
    user: { id: data.user.id, email: data.user.email ?? null },
    needsConfirmation: !data.session,
  });
});
