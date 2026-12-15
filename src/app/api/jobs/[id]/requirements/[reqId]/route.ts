import { withUser } from "@/server/http";
import { getJobRequirementService } from "@/server/services/jobRequirementService";
import { respond } from "../../../respond";

type Context = { params: Promise<{ id: string; reqId: string }> };

// No body, so no content-type check; a cross-site DELETE needs a CORS preflight, which this
// app never grants, and the session cookie is still required (same reasoning as DELETE /api/jobs/:id).
export async function DELETE(request: Request, { params }: Context) {
  const { id, reqId } = await params;
  return withUser(async (user) => {
    const result = await (await getJobRequirementService(user)).remove(id, reqId);
    return respond(result.ok ? { ok: true as const, value: { id: reqId } } : result);
  })(request);
}
