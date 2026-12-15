/**
 * Email-confirmation callback for Supabase Auth (T8). The confirmation email
 * links here with ?token_hash=…&type=email&next=/path (see
 * docs/production-setup.md for the email template). On success Supabase sets
 * the session cookies through createSupabaseServerClient and the user lands
 * on `next`; every failure goes to a fixed notice on /login.
 */
import { NextResponse } from "next/server";
import { parseConfirmParams } from "@/lib/emailConfirm";
import { resolveBackend } from "@/server/config";
import { createSupabaseServerClient } from "@/server/supabase/server";

function redirectTo(request: Request, path: string): NextResponse {
  const response = NextResponse.redirect(new URL(path, request.url), 303);
  response.headers.set("cache-control", "private, no-store");
  return response;
}

export async function GET(request: Request) {
  try {
    // Inside the try so a misconfigured backend also ends on the notice (review C1).
    if (resolveBackend() === "memory") return redirectTo(request, "/login");

    const params = parseConfirmParams(new URL(request.url).searchParams);
    if (!params.ok) return redirectTo(request, "/login?error=confirm");

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({
      type: params.value.type,
      token_hash: params.value.tokenHash,
    });
    if (error) return redirectTo(request, "/login?error=confirm");
    return redirectTo(request, params.value.next);
  } catch (error) {
    // Server log only; the user sees the generic notice.
    console.error("auth/confirm failed", error instanceof Error ? error.name : "unknown");
    return redirectTo(request, "/login?error=confirm");
  }
}
