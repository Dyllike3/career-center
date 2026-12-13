import { cookies } from "next/headers";
import { DEV_SESSION_COOKIE } from "@/server/auth";
import { resolveBackend } from "@/server/config";
import { fail, ok } from "@/server/http";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function POST(): Promise<Response> {
  try {
    if (resolveBackend() === "memory") {
      (await cookies()).delete(DEV_SESSION_COOKIE);
    } else {
      await (await createSupabaseServerClient()).auth.signOut();
    }
    return ok({ signedOut: true });
  } catch (error) {
    console.error("[auth] logout failed:", error instanceof Error ? error.message : error);
    return fail(500, "internal", "Something went wrong. Please try again.");
  }
}
