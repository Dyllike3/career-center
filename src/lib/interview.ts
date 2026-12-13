/**
 * Adaptive Career Interview (T6). Pure, framework-free.
 * RED stub: exports and types only; behavior is implemented in GREEN.
 */
import type { InterviewAnswer, InterviewChoice, InterviewQuestion } from "./contracts";
import type { Profile, Result, Skill, SkillStatus } from "./profile";
import type { ValidationResult } from "./profileInput";

export const INTERVIEW_LIMITS = {
  maxQuestions: 10,
  /** Same as the profile's evidence limit, so an accepted example always fits. */
  maxExampleChars: 1000,
  maxQuestionIdChars: 100,
} as const;

export type AnswerChoice = Exclude<InterviewChoice, "skip">;

export interface AnswerInput {
  questionId: string;
  choice: AnswerChoice;
  answer: string;
}

export interface Proposal {
  proposedStatus?: Exclude<SkillStatus, "demonstrated">;
  proposedEvidence?: string;
}

export type InterviewStep =
  | { kind: "question"; question: InterviewQuestion }
  | { kind: "follow-up"; question: InterviewQuestion; prompt: string };

export interface InterviewSession {
  questions: InterviewQuestion[];
  index: number;
  awaitingExample: boolean;
  skipped: string[];
}

function notImplemented(): never {
  throw new Error("not implemented");
}

export function questionIdFor(_skillId: string): string {
  return notImplemented();
}

export function skillIdFromQuestionId(_questionId: string): string | null {
  return notImplemented();
}

export function questionPrompt(_skillName: string): string {
  return notImplemented();
}

export function followUpPrompt(_skillName: string): string {
  return notImplemented();
}

export function selectQuestions(_profile: Profile, _excludeSkillIds: Iterable<string> = []): InterviewQuestion[] {
  return notImplemented();
}

export function startSession(_questions: InterviewQuestion[], _skipped: string[] = []): InterviewSession {
  return notImplemented();
}

export function currentStep(_session: InterviewSession): InterviewStep | null {
  return notImplemented();
}

export function chooseAnswer(_session: InterviewSession, _choice: InterviewChoice): InterviewSession {
  return notImplemented();
}

export function completeFollowUp(_session: InterviewSession): InterviewSession {
  return notImplemented();
}

export function proposalFor(_choice: InterviewChoice, _answer: string): Proposal | null {
  return notImplemented();
}

export function validateAnswerInput(_raw: unknown): ValidationResult<AnswerInput> {
  return notImplemented();
}

export function validateDecisionInput(_raw: unknown): ValidationResult<"accepted" | "rejected"> {
  return notImplemented();
}

export function applyInterviewAnswer(
  _profile: Profile,
  _answer: Pick<InterviewAnswer, "skillId" | "choice" | "proposedStatus" | "proposedEvidence">,
  _evidenceId: string,
): Result<Profile> {
  return notImplemented();
}

export function findAskableSkill(_profile: Profile, _skillId: string): Skill | null {
  return notImplemented();
}
