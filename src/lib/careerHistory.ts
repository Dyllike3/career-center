/**
 * Experiences & Projects (T7, issue #6). Pure validation for untrusted input.
 * RED stub: exports and types only; behavior is implemented in GREEN.
 */
import type { Experience, Project } from "./contracts";
import type { Profile, Result } from "./profile";
import type { ValidationResult } from "./profileInput";

export const HISTORY_LIMITS = {
  maxItems: 100,
  maxTitleLength: 200,
  maxDescriptionLength: 4000,
  maxUrlLength: 2000,
  maxSkillLinks: 50,
  maxSkillNameLength: 100,
} as const;

export type ExperienceInput = Omit<Experience, "id">;
export type ProjectInput = Omit<Project, "id">;

function notImplemented(): never {
  throw new Error("not implemented");
}

export function isIsoDate(_value: unknown): _value is string {
  return notImplemented();
}

export function validateExperienceInput(_raw: unknown): ValidationResult<ExperienceInput> {
  return notImplemented();
}

export function validateProjectInput(_raw: unknown): ValidationResult<ProjectInput> {
  return notImplemented();
}

export function resolveSkillLinks(_skillNames: string[], _profile: Profile): Result<string[]> {
  return notImplemented();
}
