import { fail, readJson, withUser } from "@/server/http";
import { getJobRequirementService } from "@/server/services/jobRequirementService";
import { MAX_JOB_BYTES, respond } from "../../respond";

type Context = { params: Promise<{ id: string }> };

/** Save only the requirements the user selected from the AI's proposals. */
export async function POST(request: Request, { params }: Context) {
  const { id } = await params;
  return withUser(async (user, req) => {
    const body = await readJson(req, MAX_JOB_BYTES);
    if (!body.ok) return fail(400, "validation_failed", body.error);
    return respond(await (await getJobRequirementService(user)).accept(id, body.value));
  })(request);
}
