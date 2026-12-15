import { validateDecisionInput } from "@/lib/interview";
import { fail, ok, readJson, withUser } from "@/server/http";
import {
  decideAnswer,
  InterviewConflictError,
  InterviewNotFoundError,
} from "@/server/services/interviewService";

/** Accept (apply to the profile) or reject one of the signed-in user's pending answers. */
export async function POST(
  request: Request,
  ctx: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await ctx.params;
  return withUser(async (user, req) => {
    const body = await readJson(req, 4 * 1024);
    if (!body.ok) return fail(400, "validation_failed", body.error);
    const decision = validateDecisionInput(body.value);
    if (!decision.ok) return fail(400, "validation_failed", decision.error, decision.fields);
    try {
      return ok(await decideAnswer(user, id, decision.value));
    } catch (error) {
      // Another user's answer id is reported as not found (we do not reveal it exists).
      if (error instanceof InterviewNotFoundError) return fail(404, "not_found", error.message);
      if (error instanceof InterviewConflictError) return fail(409, "conflict", error.message);
      throw error;
    }
  })(request);
}
