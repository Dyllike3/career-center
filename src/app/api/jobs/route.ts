import { fail, ok, readJson, withUser } from "@/server/http";
import { getJobService } from "@/server/services/jobService";
import { MAX_JOB_BYTES, respond } from "./respond";

export const GET = withUser(async (user) => {
  return ok(await (await getJobService(user)).list());
});

export const POST = withUser(async (user, request) => {
  const body = await readJson(request, MAX_JOB_BYTES);
  if (!body.ok) return fail(400, "validation_failed", body.error);
  // Only the validated title/company/url/description are used; userId, id and the rest are ignored.
  return respond(await (await getJobService(user)).create(body.value), 201);
});
