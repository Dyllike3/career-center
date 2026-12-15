import { fail, ok, readJson, withUser } from "@/server/http";
import { getPlanService } from "@/server/services/planService";
import { MAX_JOB_BYTES, respond } from "../../../jobs/respond";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, { params }: Context) {
  return withUser(async (user) => {
    const result = await (await getPlanService(user)).get((await params).id);
    return result.ok ? ok(result.value.items) : respond(result);
  })(request);
}
export async function POST(request: Request, { params }: Context) {
  return withUser(async (user, req) => {
    const body = await readJson(req, MAX_JOB_BYTES);
    if (!body.ok) return fail(400, "validation_failed", body.error);
    return respond(await (await getPlanService(user)).update((await params).id, body.value));
  })(request);
}
