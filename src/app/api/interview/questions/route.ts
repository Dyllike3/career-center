import { ok, readJson, fail, withUser } from "@/server/http";
import { generateQuestions } from "@/server/services/interviewService";

// The body is accepted for forward compatibility ({ targetJobId? } once Partner B's
// jobs exist) but nothing in it is read: questions come from the session user's profile.
export const POST = withUser(async (user, request) => {
  const body = await readJson(request, 4 * 1024);
  if (!body.ok) return fail(400, "validation_failed", body.error);
  return ok({ questions: await generateQuestions(user) });
});
