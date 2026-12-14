import { fail, ok, readJson, withUser } from "@/server/http";
import { getApplicationService } from "@/server/services/applicationService";
import { MAX_JOB_BYTES, respond } from "../jobs/respond";
export const GET = withUser(async (user) =>
  ok(await (await getApplicationService(user)).list()),
);
export const POST = withUser(async (user, request) => {
  const body = await readJson(request, MAX_JOB_BYTES);
  if (!body.ok) return fail(400, "validation_failed", body.error);
  return respond(
    await (await getApplicationService(user)).create(body.value),
    201,
  );
});
export const PATCH = withUser(async (user, request) => {
  const body = await readJson(request, MAX_JOB_BYTES);
  if (!body.ok) return fail(400, "validation_failed", body.error);
  return respond(await (await getApplicationService(user)).update(body.value));
});
