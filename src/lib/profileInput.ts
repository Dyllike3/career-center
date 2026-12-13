/**
 * Strict validation of a Career Profile received from a client (PUT
 * /api/profile). Unlike parseProfile (lenient, for stored data), this rejects
 * invalid input with per-field messages instead of dropping items.
 */
import type { Profile } from "./profile";

export const PROFILE_LIMITS = {
  maxSkills: 200,
  maxEvidencePerSkill: 50,
  maxNameLength: 100,
  maxEvidenceTextLength: 1000,
  maxUrlLength: 2000,
} as const;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; fields: Record<string, string> };

export function isUuid(value: unknown): value is string {
  void value;
  throw new Error("not implemented");
}

export function validateProfileInput(raw: unknown): ValidationResult<Profile> {
  void raw;
  throw new Error("not implemented");
}
