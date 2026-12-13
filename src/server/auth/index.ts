/** Resolves the signed-in user on the server. Never trust client-supplied ids. */
import type { AuthUser } from "@/lib/contracts";

/** Cookie used by the memory backend's development sign-in. */
export const DEV_SESSION_COOKIE = "cc_dev_session";

export function devUserFromEmail(email: string): AuthUser {
  void email;
  throw new Error("not implemented");
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  throw new Error("not implemented");
}
