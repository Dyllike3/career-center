import type { AuthUser, InterviewAnswer, InterviewQuestion } from "@/lib/contracts";
import {
  applyInterviewAnswer,
  findAskableSkill,
  proposalFor,
  questionPrompt,
  selectQuestions,
  skillIdFromQuestionId,
  type AnswerInput,
} from "@/lib/interview";
import type { Profile } from "@/lib/profile";
import { getInterviewRepository } from "../db";
import { getProfileService } from "./profileService";

/** The question or answer does not exist for this user (or is no longer askable). */
export class InterviewNotFoundError extends Error {}

/** The answer was already decided, or cannot be applied to the current profile. */
export class InterviewConflictError extends Error {}

/** Questions from the signed-in user's own profile; skills with a pending answer are left out. */
export async function generateQuestions(user: AuthUser): Promise<InterviewQuestion[]> {
  const [profile, pending] = await Promise.all([
    (await getProfileService(user)).load(),
    (await getInterviewRepository(user)).listPending(user.id),
  ]);
  return selectQuestions(profile, pending.map((a) => a.skillId));
}

export async function listPendingAnswers(user: AuthUser): Promise<InterviewAnswer[]> {
  return (await getInterviewRepository(user)).listPending(user.id);
}

/** Store the answer as a pending proposal. The profile is not changed. */
export async function submitAnswer(user: AuthUser, input: AnswerInput): Promise<InterviewAnswer> {
  const skillId = skillIdFromQuestionId(input.questionId);
  const profile = await (await getProfileService(user)).load();
  const skill = skillId ? findAskableSkill(profile, skillId) : null;
  if (!skill) throw new InterviewNotFoundError("This question is no longer available.");
  const proposal = proposalFor(input.choice, input.answer) ?? {};
  return (await getInterviewRepository(user)).insert(user.id, {
    questionId: input.questionId,
    skillId: skill.id,
    skillName: skill.name,
    question: questionPrompt(skill.name),
    choice: input.choice,
    answer: input.answer,
    ...proposal,
    decision: "pending",
  });
}

/**
 * Accept or reject one pending answer. Accept applies it through
 * ProfileService.update (re-validated); reject changes nothing in the profile.
 */
export async function decideAnswer(
  user: AuthUser,
  answerId: string,
  decision: "accepted" | "rejected",
): Promise<{ profile: Profile; answer: InterviewAnswer }> {
  const repo = await getInterviewRepository(user);
  const answer = await repo.get(user.id, answerId);
  if (!answer) throw new InterviewNotFoundError("Answer not found.");
  if (answer.decision !== "pending") throw new InterviewConflictError("This answer has already been decided.");

  const profileService = await getProfileService(user);
  let profile: Profile;
  if (decision === "accepted") {
    const result = await profileService.update((current) =>
      applyInterviewAnswer(current, answer, crypto.randomUUID()),
    );
    if (!result.ok) throw new InterviewConflictError(result.error);
    profile = result.value;
  } else {
    profile = await profileService.load();
  }

  const decided = await repo.decide(user.id, answerId, decision);
  if (!decided) throw new InterviewConflictError("This answer has already been decided.");
  return { profile, answer: decided };
}
