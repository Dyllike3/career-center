import { fail, readJson, withUser } from "@/server/http";
import { getJobService } from "@/server/services/jobService";
import { MAX_JOB_BYTES, respond } from "../respond";

type Context = { params: Promise<{ id: string }> };

// `withUser` only forwards the request, so the dynamic segment is read here and the
// session check still runs before any data access.
export async function GET(request: Request, { params }: Context) {
  const { id } = await params;
  return withUser(async (user) => respond(await (await getJobService(user)).get(id)))(request);
}

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  return withUser(async (user, req) => {
    const body = await readJson(req, MAX_JOB_BYTES);
    if (!body.ok) return fail(400, "validation_failed", body.error);
    return respond(await (await getJobService(user)).update(id, body.value));
  })(request);
}

// DELETE has no body, so there is no content-type check. A cross-site DELETE needs a CORS
// preflight, which this app never grants, and the session cookie is still required.
export async function DELETE(request: Request, { params }: Context) {
  const { id } = await params;
  return withUser(async (user) => {
    const result = await (await getJobService(user)).remove(id);
    return respond(result.ok ? { ok: true as const, value: { id } } : result);
  })(request);
}
