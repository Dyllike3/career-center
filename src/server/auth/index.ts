/**
 * Resolves the signed-in user on the server. This is the only source of user
 * identity: never trust a user id from request bodies, queries, or headers.
 */
import { cookies } from "next/headers";
import type { AuthUser } from "@/lib/contracts";
import { resolveBackend } from "../config";
import { createSupabaseServerClient } from "../supabase/server";
import { DEV_SESSION_COOKIE, devUserFromCookie } from "./devSession";

export {
  DEV_SESSION_COOKIE,
  devUserFromCookie,
  devUserFromEmail,
  isEmail,
  normalizeEmail,
} from "./devSession";

export async function getCurrentUser(): Promise<AuthUser | null> {
  if (resolveBackend() === "memory") {
    const store = await cookies();
    return devUserFromCookie(store.get(DEV_SESSION_COOKIE)?.value);
  }
  const supabase = await createSupabaseServerClient();
  // getClaims() verifies the JWT signature; never trust getSession() on the server.
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims || typeof claims.sub !== "string") return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
}
