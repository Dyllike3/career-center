/**
 * Return path after sign-in. Only same-site absolute paths are allowed, so a
 * crafted ?next= cannot send the user to another site (open redirect).
 */
export function safeNextPath(raw: unknown, fallback = "/profile"): string {
  if (typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(raw)) return fallback;
  return raw;
}

/** Pages a signed-in user is sent away from; landing there after sign-in would loop. */
const AUTH_ONLY_PATHS = ["/login", "/signup", "/auth", "/api"];

/**
 * Where a successful sign-in (or a signed-in visit to /login or /signup) goes:
 * a safe `next` (see safeNextPath), but never an auth page or an API route.
 */
export function postLoginPath(raw: unknown, fallback = "/profile"): string {
  const path = safeNextPath(raw, fallback);
  const pathname = path.split(/[?#]/, 1)[0].toLowerCase();
  const authOnly = AUTH_ONLY_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  return authOnly ? fallback : path;
}
