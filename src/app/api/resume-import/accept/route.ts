import { validateResumeAcceptance } from "@/lib/resumeImport";
import { fail, ok, readJson, withUser } from "@/server/http";
import { AcceptRejectedError, acceptResumeSkills } from "@/server/services/resumeImportService";

export const POST = withUser(async (user, request) => {
  const body = await readJson(request, 256 * 1024);
  if (!body.ok) return fail(400, "validation_failed", body.error);
  // Only `skills` is read; a userId in the body is ignored.
  const accepted = validateResumeAcceptance(body.value);
  if (!accepted.ok) return fail(400, "validation_failed", accepted.error, accepted.fields);
  try {
    return ok(await acceptResumeSkills(user, accepted.value));
  } catch (error) {
    if (error instanceof AcceptRejectedError) return fail(400, "validation_failed", error.message);
    throw error;
  }
});
