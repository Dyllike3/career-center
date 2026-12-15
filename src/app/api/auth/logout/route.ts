import { cookies } from "next/headers";
import { DEV_SESSION_COOKIE } from "@/server/auth";
import { resolveBackend } from "@/server/config";
import { assertJsonRequest, ok, withErrors } from "@/server/http";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const POST = withErrors(async (request) => {
  assertJsonRequest(request); // blocks cross-site form-triggered logout
  if (resolveBackend() === "memory") {
    (await cookies()).delete(DEV_SESSION_COOKIE);
  } else {
    await (await createSupabaseServerClient()).auth.signOut();
  }
  return ok({ signedOut: true });
});
