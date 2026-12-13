/**
 * Development sign-in for the memory backend (dev/test only; the memory
 * backend is refused in production). The cookie holds a normalized email.
 * Kept free of next/headers so src/proxy.ts can import it.
 */
import type { AuthUser } from "@/lib/contracts";

export const DEV_SESSION_COOKIE = "cc_dev_session";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(value: string): boolean {
  return value.length <= 254 && EMAIL.test(value);
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function devUserFromEmail(email: string): AuthUser {
  const normalized = normalizeEmail(email);
  return { id: `dev:${normalized}`, email: normalized };
}

export function devUserFromCookie(value: string | undefined): AuthUser | null {
  if (!value) return null;
  const email = normalizeEmail(value);
  return isEmail(email) ? devUserFromEmail(email) : null;
}
