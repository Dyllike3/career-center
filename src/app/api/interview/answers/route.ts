import { validateAnswerInput } from "@/lib/interview";
import { fail, ok, readJson, withUser } from "@/server/http";
import {
  InterviewConflictError,
  InterviewNotFoundError,
  listPendingAnswers,
  submitAnswer,
} from "@/server/services/interviewService";

/** Pending answers of the signed-in user (they survive a page refresh). */
export const GET = withUser(async (user) => ok({ answers: await listPendingAnswers(user) }));

/** Store an answer as a pending proposal. Nothing in the profile changes. */
export const POST = withUser(async (user, request) => {
  const body = await readJson(request, 16 * 1024);
  if (!body.ok) return fail(400, "validation_failed", body.error);
  // Only questionId / choice / answer are read; a userId in the body is ignored.
  const input = validateAnswerInput(body.value);
  if (!input.ok) return fail(400, "validation_failed", input.error, input.fields);
  try {
    return ok(await submitAnswer(user, input.value));
  } catch (error) {
    if (error instanceof InterviewNotFoundError) return fail(404, "not_found", error.message);
    if (error instanceof InterviewConflictError) return fail(409, "conflict", error.message);
    throw error;
  }
});
