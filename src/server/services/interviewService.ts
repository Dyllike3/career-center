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
import { PendingAnswerExistsError } from "../db/types";
import { getProfileService } from "./profileService";

/** The question or answer does not exist for this user (or is no longer askable). */
export class InterviewNotFoundError extends Error {}

/** The answer was already decided, or cannot be applied to the current profile. */
export class InterviewConflictError extends Error {}

const ALREADY_DECIDED = "This answer has already been decided.";

/** Questions from the signed-in user's own profile; skills with a pending answer are left out. */
export async function generateQuestions(user: AuthUser): Promise<InterviewQuestion[]> {
  const [profile, pending] = await Promise.all([
    (await getProfileService(user)).load(),
    (await getInterviewRepository(user)).listPending(user.id),
  ]);
  return selectQuestions(
    profile,
    pending.map((a) => a.skillId),
  );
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
  // Only "used" carries an example; text sent with other choices is not stored.
  const answer = input.choice === "used" ? input.answer : "";
  const proposal = proposalFor(input.choice, answer) ?? {};
  try {
    return await (
      await getInterviewRepository(user)
    ).insert(user.id, {
      questionId: input.questionId,
      skillId: skill.id,
      skillName: skill.name,
      question: questionPrompt(skill.name),
      choice: input.choice,
      answer,
      ...proposal,
      decision: "pending",
    });
  } catch (error) {
    if (error instanceof PendingAnswerExistsError) {
      throw new InterviewConflictError(
        `You already answered about ${skill.name}. Accept or reject that answer first.`,
      );
    }
    throw error;
  }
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
  if (answer.decision !== "pending") throw new InterviewConflictError(ALREADY_DECIDED);

  const profileService = await getProfileService(user);
  if (decision === "rejected") {
    const decided = await repo.decide(user.id, answerId, "rejected");
    if (!decided) throw new InterviewConflictError(ALREADY_DECIDED);
    return { profile: await profileService.load(), answer: decided };
  }

  // Accept: check it still applies (dry run, nothing saved), then claim the
  // answer, then apply it. Claiming first means an overlapping second accept
  // gets 409 instead of applying the proposal twice.
  const dryRun = applyInterviewAnswer(await profileService.load(), answer, crypto.randomUUID());
  if (!dryRun.ok) throw new InterviewConflictError(dryRun.error);
  const claimed = await repo.decide(user.id, answerId, "accepted");
  if (!claimed) throw new InterviewConflictError(ALREADY_DECIDED);

  let result: Awaited<ReturnType<typeof profileService.update>>;
  try {
    result = await profileService.update((current) =>
      applyInterviewAnswer(current, answer, crypto.randomUUID()),
    );
  } catch (error) {
    await repo.reopen(user.id, answerId); // the profile was not saved; let the user try again
    throw error;
  }
  if (!result.ok) {
    await repo.reopen(user.id, answerId);
    throw new InterviewConflictError(result.error);
  }
  return { profile: result.value, answer: claimed };
}
