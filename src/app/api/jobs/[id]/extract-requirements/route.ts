import { fail, readJson, withUser } from "@/server/http";
import { LlmQuotaExceededError, LlmUnavailableError } from "@/server/llm";
import { getJobRequirementService } from "@/server/services/jobRequirementService";
import { AiInvalidOutputError } from "@/server/services/resumeImportService";
import { respond } from "../../respond";

type Context = { params: Promise<{ id: string }> };

/** Ask the AI for requirement proposals. Nothing is saved; the user confirms separately. */
export async function POST(request: Request, { params }: Context) {
  const { id } = await params;
  return withUser(async (user, req) => {
    // The body is unused, but requiring JSON keeps this POST from being triggered by a plain form post.
    const body = await readJson(req, 1024);
    if (!body.ok) return fail(400, "validation_failed", body.error);
    try {
      return respond(await (await getJobRequirementService(user)).propose(id));
    } catch (error) {
      if (error instanceof AiInvalidOutputError) {
        // Never echo the raw model output. Log only the validator message (no job text).
        console.error("[jd-extraction] invalid AI output:", error.message);
        return fail(
          502,
          "ai_invalid_output",
          "The AI returned something we could not use. Nothing was saved; please try again.",
        );
      }
      if (error instanceof LlmQuotaExceededError) {
        return fail(429, "ai_unavailable", "The demo AI request limit has been reached.");
      }
      if (error instanceof LlmUnavailableError) {
        console.error("[jd-extraction] LLM unavailable");
        return fail(
          503,
          "ai_unavailable",
          "The AI service is unavailable right now. Nothing was saved; your job is unchanged.",
        );
      }
      throw error;
    }
  })(request);
}
