import { RESUME_LIMITS } from "@/lib/resumeImport";
import { fail, ok, readJson, withUser } from "@/server/http";
import { LlmUnavailableError } from "@/server/llm";
import { AiInvalidOutputError, extractResumeSkills } from "@/server/services/resumeImportService";

export const POST = withUser(async (user, request) => {
  // Byte limit with headroom for JSON escaping; the character limit is checked below.
  const body = await readJson(request, RESUME_LIMITS.maxChars * 4 + 1024);
  if (!body.ok) return fail(400, "validation_failed", body.error);
  const text = (body.value as { text?: unknown } | null)?.text;
  if (typeof text !== "string" || text.trim() === "") {
    return fail(400, "validation_failed", "Paste your resume text first.", { text: "Required." });
  }
  if (text.length > RESUME_LIMITS.maxChars) {
    return fail(413, "payload_too_large", `Resume text must be at most ${RESUME_LIMITS.maxChars} characters.`);
  }
  try {
    return ok(await extractResumeSkills(user, text));
  } catch (error) {
    if (error instanceof AiInvalidOutputError) {
      // Never echo the raw model output.
      return fail(502, "ai_invalid_output", "The AI returned something we could not use. Nothing was saved; please try again.");
    }
    if (error instanceof LlmUnavailableError) {
      console.error("[resume-import] LLM unavailable:", error.message);
      return fail(503, "ai_unavailable", "The AI service is unavailable right now. Nothing was saved; your text is still here.");
    }
    throw error;
  }
});
