/**
 * Parameters of the email-confirmation link (/auth/confirm). Pure: no I/O.
 * Only sign-up confirmation is supported; other Supabase OTP flows (recovery,
 * invite, magic link, email change) are rejected until they exist.
 */
import type { Result } from "./profile";
import { safeNextPath } from "./safeRedirect";

export const CONFIRM_TYPES = ["email", "signup"] as const;
export type ConfirmType = (typeof CONFIRM_TYPES)[number];

export interface ConfirmParams {
  tokenHash: string;
  type: ConfirmType;
  next: string;
}

const TOKEN_HASH = /^[A-Za-z0-9_-]{1,512}$/;

function isConfirmType(value: unknown): value is ConfirmType {
  return (CONFIRM_TYPES as readonly unknown[]).includes(value);
}

export function parseConfirmParams(params: URLSearchParams): Result<ConfirmParams> {
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  if (!tokenHash || !TOKEN_HASH.test(tokenHash))
    return { ok: false, error: "Invalid confirmation link." };
  if (!isConfirmType(type)) return { ok: false, error: "Invalid confirmation link." };
  return { ok: true, value: { tokenHash, type, next: safeNextPath(params.get("next")) } };
}
