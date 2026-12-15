import { RESUME_LIMITS, validateResumeText } from "@/lib/resumeImport";
import { fail, ok, readJson, withUser } from "@/server/http";
import { LlmQuotaExceededError, LlmUnavailableError } from "@/server/llm";
import { AiInvalidOutputError, extractResumeSkills } from "@/server/services/resumeImportService";

export const POST = withUser(async (user, request) => {
  // Byte limit with headroom for JSON escaping; the character limit is checked below.
  const body = await readJson(request, RESUME_LIMITS.maxChars * 4 + 1024);
  if (!body.ok) return fail(400, "validation_failed", body.error);
  const text = validateResumeText(body.value);
  if (!text.ok) {
    return text.reason === "too_long"
      ? fail(413, "payload_too_large", text.error)
      : fail(400, "validation_failed", text.error, { text: "Required." });
  }
  try {
    return ok(await extractResumeSkills(user, text.value));
  } catch (error) {
    if (error instanceof AiInvalidOutputError) {
      // Never echo the raw model output. Log only the validator message (no resume text).
      console.error("[resume-import] invalid AI output:", error.message);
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
      console.error("[resume-import] LLM unavailable:", error.message);
      return fail(
        503,
        "ai_unavailable",
        "The AI service is unavailable right now. Nothing was saved; your text is still here.",
      );
    }
    throw error;
  }
});
