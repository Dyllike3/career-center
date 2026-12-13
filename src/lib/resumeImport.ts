/**
 * AI Resume Import — pure domain logic (issue #3).
 * STUB for the RED commit: signatures only.
 */
import type { ValidationResult } from "./profileInput";
import type { Profile, Result } from "./profile";

export const RESUME_LIMITS = { maxChars: 50_000, maxProposals: 100, maxQuoteChars: 300 } as const;

export type ProposedStatus = "self-reported" | "demonstrated" | "unknown";

export interface ProposedSkill {
  name: string;
  suggestedStatus: ProposedStatus;
  evidenceQuote?: string;
  alreadyInProfile: boolean;
}

export interface ResumeExtraction {
  skills: ProposedSkill[];
  rejected: { name: string; reason: string }[];
}

export interface AcceptedSkill {
  name: string;
  status: ProposedStatus;
  evidenceText?: string;
}

export interface ExtractionPrompt {
  system: string;
  user: string;
}

export const EXTRACTION_SCHEMA: Record<string, unknown> = {};

export function buildExtractionPrompt(resumeText: string): ExtractionPrompt {
  void resumeText;
  throw new Error("not implemented");
}

export function validateExtraction(
  raw: unknown,
  resumeText: string,
  profile: Profile,
): Result<ResumeExtraction> {
  void [raw, resumeText, profile];
  throw new Error("not implemented");
}

export function validateResumeAcceptance(raw: unknown): ValidationResult<AcceptedSkill[]> {
  void raw;
  throw new Error("not implemented");
}

export function applyAcceptedSkills(
  profile: Profile,
  accepted: AcceptedSkill[],
  newId: () => string,
): { profile: Profile; added: string[]; skipped: string[] } {
  void [profile, accepted, newId];
  throw new Error("not implemented");
}
