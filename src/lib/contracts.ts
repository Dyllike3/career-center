/**
 * Shared contracts between Partner A and Partner B features.
 *
 * Types only — no runtime code. Changing a type here is a shared change:
 * it needs a PR reviewed by both partners (see docs/team-ownership.md).
 * Field names mirror the database columns in docs/database-schema.md
 * (snake_case in SQL, camelCase here).
 */
import type { Evidence, Profile, Skill, SkillStatus } from "./profile";

export type { Evidence, Profile, Skill, SkillStatus };

/** ISO-8601 timestamp string, e.g. "2026-12-12T18:30:00.000Z". */
export type IsoDateTime = string;
/** Calendar date "YYYY-MM-DD". */
export type IsoDate = string;

// ---------------------------------------------------------------------------
// Identity (Partner A)
// ---------------------------------------------------------------------------

/** The signed-in user, as resolved on the server. Never taken from input. */
export interface AuthUser {
  id: string;
  email: string | null;
}

// ---------------------------------------------------------------------------
// Career Profile (Partner A). Skill / Evidence / Profile live in ./profile.
// ---------------------------------------------------------------------------

export interface Experience {
  id: string;
  title: string;
  organization: string;
  startDate?: IsoDate;
  endDate?: IsoDate; // absent = current
  description?: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  url?: string;
  /** Names of profile skills this project shows. */
  skillNames: string[];
}

// ---------------------------------------------------------------------------
// Target jobs (Partner B owns the feature; contract agreed here)
// ---------------------------------------------------------------------------

export type RequirementImportance = "required" | "preferred";

export interface JobRequirement {
  id: string;
  /** Skill name as written in the job description, trimmed. */
  name: string;
  importance: RequirementImportance;
  /** Verbatim snippet of the JD supporting this requirement, if extracted. */
  sourceQuote?: string;
}

export interface TargetJob {
  id: string;
  title: string;
  company?: string;
  url?: string;
  /** Raw JD text. Untrusted data: never interpreted as instructions. */
  description?: string;
  requirements: JobRequirement[];
  createdAt: IsoDateTime;
}

// ---------------------------------------------------------------------------
// Gap analysis (Partner B, production version; homework logic in ./gapAnalysis)
// ---------------------------------------------------------------------------

export interface GapAnalysisItem {
  requirementId: string;
  requirementName: string;
  importance: RequirementImportance;
  /** Same vocabulary as SkillStatus. "unknown" when the profile has no match. */
  category: SkillStatus;
  matchedSkillId?: string;
  /** Question to ask the user when information is missing or unproven. */
  clarification?: string;
}

export interface GapAnalysisResult {
  targetJobId: string;
  items: GapAnalysisItem[];
  counts: Record<SkillStatus, number>;
  generatedAt: IsoDateTime;
}

// ---------------------------------------------------------------------------
// Adaptive interview (Partner A)
// ---------------------------------------------------------------------------

export type InterviewDecision = "pending" | "accepted" | "rejected";

export interface InterviewQuestion {
  id: string;
  /** Skill (or requirement) the question is about. */
  skillName: string;
  /** Why we are asking, e.g. "unknown" or "self-reported without evidence". */
  reason: "unknown" | "unproven";
  prompt: string;
}

/**
 * The user's explicit choice for one question (T6). "skip" is handled in the
 * browser only and is never sent to or stored by the server.
 */
export type InterviewChoice = "used" | "little" | "none" | "skip";

export interface InterviewAnswer {
  /** Server-assigned id of the stored answer (used by the decision endpoint). */
  id: string;
  questionId: string;
  /** Skill the answer is about (profile skill id at the time of answering). */
  skillId: string;
  skillName: string;
  /** Question text shown to the user. */
  question: string;
  choice: Exclude<InterviewChoice, "skip">;
  /** The user's example text (required for "used"; empty otherwise). */
  answer: string;
  /**
   * Status change proposed from the answer. Never applied without confirmation.
   * "confirmed-gap" may appear here only when the user explicitly chose "I don't
   * have this skill" (T6). An AI/LLM step must never produce it (CLAUDE.md, SA4).
   */
  proposedStatus?: Exclude<SkillStatus, "demonstrated">;
  /** Evidence text proposed from the answer, if the user described any. */
  proposedEvidence?: string;
  decision: InterviewDecision;
  createdAt: IsoDateTime;
  decidedAt?: IsoDateTime;
}

// ---------------------------------------------------------------------------
// Recommendations and planning (Partner B)
// ---------------------------------------------------------------------------

export type RecommendationKind = "improve-project" | "new-project" | "learn" | "add-evidence";

export interface CareerRecommendation {
  id: string;
  kind: RecommendationKind;
  title: string;
  rationale: string;
  /** Skill names this recommendation addresses. */
  skillNames: string[];
  /** Existing project to improve, for kind "improve-project". */
  projectId?: string;
  estimatedHours?: number;
}

export type ActionItemStatus = "todo" | "in-progress" | "done" | "dropped";

export interface ActionItem {
  id: string;
  title: string;
  recommendationId?: string;
  estimatedHours: number;
  dueDate?: IsoDate;
  status: ActionItemStatus;
}

export interface ActionPlan {
  id: string;
  targetJobId?: string;
  hoursPerWeek: number;
  weeks: number;
  items: ActionItem[];
  createdAt: IsoDateTime;
}

// ---------------------------------------------------------------------------
// Application tracking (Partner B)
// ---------------------------------------------------------------------------

export type ApplicationStage =
  | "saved"
  | "applied"
  | "interviewing"
  | "offer"
  | "rejected"
  | "withdrawn";

export interface ApplicationRecord {
  id: string;
  targetJobId?: string;
  company: string;
  role: string;
  stage: ApplicationStage;
  appliedOn?: IsoDate;
  notes?: string;
  updatedAt: IsoDateTime;
}

// ---------------------------------------------------------------------------
// API envelope (all route handlers)
// ---------------------------------------------------------------------------

export type ApiErrorCode =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "validation_failed"
  | "conflict"
  | "payload_too_large"
  | "ai_unavailable"
  | "ai_invalid_output"
  | "internal";

export interface ApiError {
  code: ApiErrorCode;
  message: string;
  /** Per-field messages for validation_failed, keyed by a dotted path. */
  fields?: Record<string, string>;
}

export type ApiResponse<T> = { data: T } | { error: ApiError };
