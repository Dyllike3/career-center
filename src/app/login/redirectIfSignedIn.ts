import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";

/**
 * Sends a visitor who is already signed in from /login or /signup on to
 * `next` (already checked with postLoginPath). If the session cannot be
 * resolved, the form is shown: signing in again is the way out.
 */
export async function redirectIfSignedIn(next: string): Promise<void> {
  let signedIn = false;
  try {
    signedIn = (await getCurrentUser()) !== null;
  } catch (error) {
    console.error(
      "[login] could not resolve user:",
      error instanceof Error ? error.message : error,
    );
  }
  // redirect() throws; keep it outside the try so it is not swallowed.
  if (signedIn) redirect(next);
}
