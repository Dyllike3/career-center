/**
 * Adaptive Career Interview (T6). Pure, framework-free.
 *
 * Domain rules (CLAUDE.md):
 * - Missing evidence is not missing ability: unknown / unproven skills are
 *   asked about, never treated as gaps.
 * - Answers only produce proposals. Only the user's explicit "I don't have
 *   this skill" can propose `confirmed-gap`; nothing here proposes
 *   `demonstrated`.
 */
import type { InterviewAnswer, InterviewChoice, InterviewQuestion } from "./contracts";
import {
  addEvidence,
  updateSkill,
  type Profile,
  type Result,
  type Skill,
  type SkillStatus,
} from "./profile";
import { isUuid, type ValidationResult } from "./profileInput";

export const INTERVIEW_LIMITS = {
  maxQuestions: 10,
  /** Same as the profile's evidence limit, so an accepted example always fits. */
  maxExampleChars: 1000,
  maxQuestionIdChars: 100,
} as const;

export type AnswerChoice = Exclude<InterviewChoice, "skip">;

const ANSWER_CHOICES: readonly AnswerChoice[] = ["used", "little", "none"];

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
  /** Question ids skipped in this session; they are not asked again. */
  skipped: string[];
}

const QUESTION_PREFIX = "skill:";

export function questionIdFor(skillId: string): string {
  return `${QUESTION_PREFIX}${skillId}`;
}

export function skillIdFromQuestionId(questionId: string): string | null {
  if (!questionId.startsWith(QUESTION_PREFIX)) return null;
  const id = questionId.slice(QUESTION_PREFIX.length);
  return isUuid(id) ? id : null;
}

export function questionPrompt(skillName: string): string {
  return `Have you used ${skillName}? If so, tell us where and what you did with it.`;
}

export function followUpPrompt(skillName: string): string {
  return `Describe one concrete example of using ${skillName}: where it was and what you did.`;
}

/** Why a skill should be asked about, or null if the selection table excludes it. */
function reasonFor(skill: Skill): InterviewQuestion["reason"] | null {
  if (skill.status === "unknown") return "unknown";
  if (skill.status === "self-reported" && skill.evidence.length === 0) return "unproven";
  return null;
}

/**
 * Questions for a profile: unknown skills first, then self-reported skills
 * without evidence; ties keep profile order. At most INTERVIEW_LIMITS.maxQuestions.
 */
export function selectQuestions(
  profile: Profile,
  excludeSkillIds: Iterable<string> = [],
): InterviewQuestion[] {
  const excluded = new Set(excludeSkillIds);
  const candidates = profile.skills.flatMap((skill) => {
    const reason = reasonFor(skill);
    return reason && !excluded.has(skill.id) ? [{ skill, reason }] : [];
  });
  const priority = { unknown: 1, unproven: 2 } as const;
  // Array.prototype.sort is stable, so ties keep profile order.
  candidates.sort((a, b) => priority[a.reason] - priority[b.reason]);
  return candidates.slice(0, INTERVIEW_LIMITS.maxQuestions).map(({ skill, reason }) => ({
    id: questionIdFor(skill.id),
    skillName: skill.name,
    reason,
    prompt: questionPrompt(skill.name),
  }));
}

/** The skill a question is about, if the selection table still allows asking it. */
export function findAskableSkill(profile: Profile, skillId: string): Skill | null {
  const skill = profile.skills.find((s) => s.id === skillId);
  return skill && reasonFor(skill) ? skill : null;
}

// ---------------------------------------------------------------------------
// Adaptive session (client-side state machine)
// ---------------------------------------------------------------------------

export function startSession(
  questions: InterviewQuestion[],
  skipped: string[] = [],
): InterviewSession {
  const skip = new Set(skipped);
  return {
    questions: questions.filter((q) => !skip.has(q.id)).slice(0, INTERVIEW_LIMITS.maxQuestions),
    index: 0,
    awaitingExample: false,
    skipped: [...skipped],
  };
}

export function currentStep(session: InterviewSession): InterviewStep | null {
  const question = session.questions[session.index];
  if (!question) return null;
  return session.awaitingExample
    ? { kind: "follow-up", question, prompt: followUpPrompt(question.skillName) }
    : { kind: "question", question };
}

function advance(session: InterviewSession): InterviewSession {
  return { ...session, index: session.index + 1, awaitingExample: false };
}

/** "used" asks one follow-up for an example; every other choice moves on. */
export function chooseAnswer(session: InterviewSession, choice: InterviewChoice): InterviewSession {
  const step = currentStep(session);
  if (!step || step.kind !== "question") return session;
  if (choice === "used") return { ...session, awaitingExample: true };
  if (choice === "skip")
    return advance({ ...session, skipped: [...session.skipped, step.question.id] });
  return advance(session);
}

/** Leave the follow-up without answering: back to the same question (nothing is sent or skipped). */
export function cancelFollowUp(session: InterviewSession): InterviewSession {
  return session.awaitingExample ? { ...session, awaitingExample: false } : session;
}

/** The example for "used" was given; move to the next question (never a second follow-up). */
export function completeFollowUp(session: InterviewSession): InterviewSession {
  return session.awaitingExample ? advance(session) : session;
}

// ---------------------------------------------------------------------------
// Answers → proposals
// ---------------------------------------------------------------------------

/** What an answer proposes. Skip proposes nothing. Never `demonstrated`. */
export function proposalFor(choice: InterviewChoice, answer: string): Proposal | null {
  switch (choice) {
    case "used":
      return { proposedStatus: "self-reported", proposedEvidence: answer.trim() };
    case "little":
      return { proposedStatus: "self-reported" };
    case "none":
      return { proposedStatus: "confirmed-gap" };
    case "skip":
      return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validateAnswerInput(raw: unknown): ValidationResult<AnswerInput> {
  if (!isRecord(raw))
    return {
      ok: false,
      error: "Some fields are invalid.",
      fields: { body: "Expected an object." },
    };
  const fields: Record<string, string> = {};
  const { questionId, choice, answer } = raw;

  if (typeof questionId !== "string" || questionId.trim() === "") {
    fields.questionId = "Question id is required.";
  } else if (questionId.length > INTERVIEW_LIMITS.maxQuestionIdChars) {
    fields.questionId = "Question id is too long.";
  }

  const validChoice =
    typeof choice === "string" && (ANSWER_CHOICES as readonly string[]).includes(choice);
  if (!validChoice)
    fields.choice = "Choose one of: I've used it, I know a little, I don't have this skill.";

  let text = "";
  if (answer !== undefined && answer !== null) {
    if (typeof answer !== "string") fields.answer = "Answer must be text.";
    else text = answer.trim();
  }
  if (!fields.answer) {
    if (choice === "used" && text === "") {
      fields.answer = "Describe one example of using this skill.";
    } else if (text.length > INTERVIEW_LIMITS.maxExampleChars) {
      fields.answer = `Your answer must be at most ${INTERVIEW_LIMITS.maxExampleChars} characters.`;
    }
  }

  if (Object.keys(fields).length > 0)
    return { ok: false, error: "Some fields are invalid.", fields };
  return {
    ok: true,
    value: { questionId: questionId as string, choice: choice as AnswerChoice, answer: text },
  };
}

export function validateDecisionInput(raw: unknown): ValidationResult<"accepted" | "rejected"> {
  const decision = isRecord(raw) ? raw.decision : undefined;
  if (decision === "accepted" || decision === "rejected") return { ok: true, value: decision };
  return {
    ok: false,
    error: "Some fields are invalid.",
    fields: { decision: "Decision must be accepted or rejected." },
  };
}

// ---------------------------------------------------------------------------
// Applying an accepted answer
// ---------------------------------------------------------------------------

const NOT_IN_PROFILE = "This skill is no longer in your profile, so the answer cannot be applied.";

/** Status after accepting: "used"/"little" never lower a status; "none" confirms the gap the user stated. */
function nextStatus(current: SkillStatus, choice: AnswerChoice): SkillStatus {
  if (choice === "none") return "confirmed-gap";
  return current === "unknown" || current === "confirmed-gap" ? "self-reported" : current;
}

/**
 * True when accepting would leave the skill exactly as it is (INT-1): no
 * evidence to add and the status would not change, e.g. "I know a little" on a
 * skill that is already Self-reported.
 */
export function proposalChangesNothing(current: SkillStatus, choice: AnswerChoice): boolean {
  return choice !== "used" && nextStatus(current, choice) === current;
}

export function applyInterviewAnswer(
  profile: Profile,
  answer: Pick<InterviewAnswer, "skillId" | "choice" | "proposedStatus" | "proposedEvidence">,
  evidenceId: string,
): Result<Profile> {
  // Defense in depth: a stored answer may only confirm a gap if the user chose "none".
  if (answer.proposedStatus === "confirmed-gap" && answer.choice !== "none") {
    return { ok: false, error: "This answer cannot confirm a gap." };
  }
  const skill = profile.skills.find((s) => s.id === answer.skillId);
  if (!skill) return { ok: false, error: NOT_IN_PROFILE };

  let next = profile;
  if (answer.choice === "used") {
    const added = addEvidence(next, skill.id, { text: answer.proposedEvidence ?? "" }, evidenceId);
    if (!added.ok) return added;
    next = added.value;
  }
  return updateSkill(next, skill.id, {
    name: skill.name,
    status: nextStatus(skill.status, answer.choice),
  });
}
