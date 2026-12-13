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
